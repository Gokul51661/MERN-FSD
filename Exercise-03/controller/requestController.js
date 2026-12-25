const mongoose = require('mongoose');
const Request = require('../model/requestSchema');
const requestServices = require('../service/requestServices');
const idIsValid = (id) => mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(id);
const editableFields = ['loanType', 'amount', 'tenureMonths', 'purpose'];
function validationErrors(error) { return Object.values(error.errors || {}).map((item) => ({ field: item.path, message: item.message })); }

async function createRequest(req, res, next) {
  try {
    const body = req.body || {};
    const request = await requestServices.createRequest({ user: req.user._id, loanType: body.loanType, amount: body.amount, tenureMonths: body.tenureMonths, purpose: body.purpose, status: 'PENDING' });
    return res.status(201).json({ success: true, message: 'Request created successfully', request });
  } catch (error) { if (error.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Validation failed', errors: validationErrors(error) }); return next(error); }
}
async function getMyRequests(req, res, next) {
  try { const requests = await requestServices.findOwnRequests(req.user._id); return res.status(200).json({ success: true, message: 'Requests fetched successfully', count: requests.length, requests }); } catch (error) { return next(error); }
}
async function getAllRequests(_req, res, next) {
  try { const requests = await requestServices.findAllRequests(); return res.status(200).json({ success: true, message: 'Requests fetched successfully', count: requests.length, requests }); } catch (error) { return next(error); }
}
async function getRequest(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid request id' });
  try {
    const request = await requestServices.findRequest(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (req.user.role !== 'ADMIN' && String(request.user._id) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Access denied: you can only access your own requests' });
    return res.status(200).json({ success: true, message: 'Request fetched successfully', request });
  } catch (error) { return next(error); }
}
async function ownedPendingRequest(req, res) {
  if (!idIsValid(req.params.id)) { res.status(400).json({ success: false, message: 'Invalid request id' }); return null; }
  const request = await requestServices.findRequest(req.params.id);
  if (!request) { res.status(404).json({ success: false, message: 'Request not found' }); return null; }
  if (String(request.user._id) !== String(req.user._id)) { res.status(403).json({ success: false, message: 'Access denied: only the owner can edit or cancel this request' }); return null; }
  if (request.status !== 'PENDING') { res.status(409).json({ success: false, message: `Request is already ${request.status} and cannot be changed` }); return null; }
  return request;
}
async function updateRequest(req, res, next) {
  try {
    const request = await ownedPendingRequest(req, res); if (!request) return;
    const body = req.body || {}; const keys = Object.keys(body);
    if (keys.some((key) => !editableFields.includes(key))) return res.status(400).json({ success: false, message: 'Only loanType, amount, tenureMonths and purpose can be edited' });
    if (!keys.length) return res.status(400).json({ success: false, message: 'No fields provided to update' });
    for (const key of keys) request[key] = body[key];
    try { await request.save(); } catch (error) { if (error.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Validation failed', errors: validationErrors(error) }); throw error; }
    await request.populate([{ path: 'user', select: 'name email role' }, { path: 'reviewedBy', select: 'name email' }]);
    return res.status(200).json({ success: true, message: 'Request updated successfully', request });
  } catch (error) { return next(error); }
}
async function cancelRequest(req, res, next) {
  try {
    const request = await ownedPendingRequest(req, res); if (!request) return;
    request.status = 'CANCELLED'; await request.save();
    return res.status(200).json({ success: true, message: 'Request cancelled successfully', request });
  } catch (error) { return next(error); }
}
async function decideRequest(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid request id' });
  try {
    const request = await requestServices.findRequest(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.status !== 'PENDING') return res.status(409).json({ success: false, message: `Request is already ${request.status} and cannot be changed` });
    const { status, remarks } = req.body || {};
    if (!['APPROVED', 'REJECTED'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED' });
    if (status === 'REJECTED' && !String(remarks || '').trim()) return res.status(400).json({ success: false, message: 'Remarks are required when rejecting a request' });
    if (remarks !== undefined && (typeof remarks !== 'string' || remarks.length > 300)) return res.status(400).json({ success: false, message: 'Validation failed', errors: [{ field: 'remarks', message: 'Remarks must be at most 300 characters' }] });
    request.status = status; request.remarks = typeof remarks === 'string' ? remarks.trim() : ''; request.reviewedBy = req.user._id; request.reviewedAt = new Date();
    await request.save();
    await request.populate([{ path: 'user', select: 'name email role' }, { path: 'reviewedBy', select: 'name email' }]);
    const message = status === 'APPROVED' ? 'Request approved successfully' : 'Request rejected successfully';
    return res.status(200).json({ success: true, message, request });
  } catch (error) { return next(error); }
}
module.exports = { createRequest, getMyRequests, getAllRequests, getRequest, updateRequest, cancelRequest, decideRequest };
