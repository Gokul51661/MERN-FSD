const mongoose = require('mongoose');
const User = require('../model/userSchema');
const Request = require('../model/requestSchema');
async function listUsers() { return User.find().select('-password'); }
async function findUser(id) { return User.findById(id).select('-password'); }
async function findUserRequests(id) { return Request.find({ user: id }).populate('user', 'name email role').populate('reviewedBy', 'name email'); }

async function deleteUserAndRequests(id) {
  const user = await User.findById(id);
  if (!user) return null;
  if (user.role === 'ADMIN') return { forbidden: true };
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        const deletedRequests = await Request.countDocuments({ user: id }).session(session);
        await Request.deleteMany({ user: id }).session(session);
        await User.deleteOne({ _id: id }).session(session);
        result = { deletedRequests };
      });
      return result;
    } catch (error) {
      const unsupported = /replica set|transaction numbers are only allowed|does not support transactions/i.test(error.message);
      if (!unsupported) throw error;
    }
  } finally { await session.endSession(); }

  // Standalone MongoDB fallback: retain a snapshot and restore it if user deletion fails.
  const snapshot = await Request.find({ user: id }).lean();
  const deletedRequests = snapshot.length;
  try {
    await Request.deleteMany({ user: id });
    const deletedUser = await User.findOneAndDelete({ _id: id, role: 'USER' });
    if (!deletedUser) throw new Error('User deletion did not complete');
    return { deletedRequests };
  } catch (error) {
    if (snapshot.length) await Request.insertMany(snapshot, { ordered: true });
    throw error;
  }
}
module.exports = { listUsers, findUser, findUserRequests, deleteUserAndRequests };
