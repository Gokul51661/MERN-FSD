const userServices = require('../service/userServices');
const allowedFields = new Set(['name', 'email', 'password', 'age', 'role']);

function validId(id) { return /^[a-f\d]{24}$/i.test(id); }

async function listUsers(_req, res, next) {
  try { return res.status(200).json({ message: 'Users fetched successfully', users: await userServices.listUsers() }); }
  catch (error) { return next(error); }
}

async function getUser(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
  try {
    const user = await userServices.findUser(req.params.id);
    return user ? res.status(200).json({ message: 'User fetched successfully', user }) : res.status(404).json({ message: 'User not found' });
  } catch (error) { return next(error); }
}

async function updateUser(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
  const fields = req.body || {};
  const keys = Object.keys(fields);
  if (!keys.length) return res.status(400).json({ message: 'No fields provided to update' });
  if (keys.some((key) => !allowedFields.has(key))) return res.status(400).json({ message: 'Validation failed', errors: [{ message: 'Unknown update field' }] });
  if (req.user.role !== 'ADMIN' && Object.prototype.hasOwnProperty.call(fields, 'role')) {
    return res.status(403).json({ message: 'Only ADMIN can change a role' });
  }
  try {
    const user = await userServices.updateUser(req.params.id, fields);
    return user ? res.status(200).json({ message: 'User updated successfully', user }) : res.status(404).json({ message: 'User not found' });
  } catch (error) { return next(error); }
}

async function deleteUser(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
  try {
    const user = await userServices.deleteUser(req.params.id);
    return user ? res.status(200).json({ message: 'User deleted successfully', user }) : res.status(404).json({ message: 'User not found' });
  } catch (error) { return next(error); }
}

module.exports = { listUsers, getUser, updateUser, deleteUser };
