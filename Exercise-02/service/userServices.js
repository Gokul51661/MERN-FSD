const User = require('../model/userSchema');

async function listUsers() { return User.find(); }
async function findUser(id) { return User.findById(id); }

async function updateUser(id, fields) {
  const user = await User.findById(id).select('+password');
  if (!user) return null;
  Object.keys(fields).forEach((key) => { user[key] = fields[key]; });
  await user.save();
  return user;
}

async function deleteUser(id) { return User.findByIdAndDelete(id); }

module.exports = { listUsers, findUser, updateUser, deleteUser };
