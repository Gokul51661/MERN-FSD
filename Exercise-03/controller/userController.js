const mongoose = require('mongoose');
const userServices = require('../service/userServices');
const requestServices = require('../service/requestServices');
const validId = (id) => mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(id);
async function listUsers(_req, res, next) { try { return res.status(200).json({ success: true, message: 'Users fetched successfully', users: await userServices.listUsers() }); } catch (error) { return next(error); } }
async function getUser(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user id' });
  try { const user = await userServices.findUser(req.params.id); return user ? res.status(200).json({ success: true, message: 'User fetched successfully', user }) : res.status(404).json({ success: false, message: 'User not found' }); } catch (error) { return next(error); }
}
async function getUserRequests(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user id' });
  try {
    if (!(await userServices.findUser(req.params.id))) return res.status(404).json({ success: false, message: 'User not found' });
    const requests = await userServices.findUserRequests(req.params.id);
    return res.status(200).json({ success: true, message: 'Requests fetched successfully', count: requests.length, requests });
  } catch (error) { return next(error); }
}
async function deleteUser(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user id' });
  try {
    const result = await userServices.deleteUserAndRequests(req.params.id);
    if (!result) return res.status(404).json({ success: false, message: 'User not found' });
    if (result.forbidden) return res.status(403).json({ success: false, message: 'ADMIN account cannot be deleted' });
    return res.status(200).json({ success: true, message: 'User and their requests deleted successfully', deletedRequests: result.deletedRequests });
  } catch (error) { return next(error); }
}
module.exports = { listUsers, getUser, getUserRequests, deleteUser };
