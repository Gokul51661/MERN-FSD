const Request = require('../model/requestSchema');
const population = [{ path: 'user', select: 'name email role' }, { path: 'reviewedBy', select: 'name email' }];
async function createRequest(data) { const request = await Request.create(data); return Request.findById(request._id).populate(population); }
async function findOwnRequests(userId) { return Request.find({ user: userId }).populate(population).sort({ createdAt: -1 }); }
async function findAllRequests() { return Request.find().populate(population).sort({ createdAt: -1 }); }
async function findRequest(id) { return Request.findById(id).populate(population); }
async function saveRequest(request) { await request.save(); return request.populate(population); }
async function countForUser(userId) { return Request.countDocuments({ user: userId }); }
module.exports = { createRequest, findOwnRequests, findAllRequests, findRequest, saveRequest, countForUser };
