const userServices = require('../service/userServices');

const createUser = async (req, res, next) => {
  try {
    const user = await userServices.addUser(req.body);
    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const users = await userServices.getAllUsers({
      search: req.query.search,
      role: req.query.role,
    });
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    return next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userServices.getAUser(req.params.id);
    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    return next(error);
  }
};

const patchUser = async (req, res, next) => {
  try {
    const updatedUser = await userServices.updateUser(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
};

const removeUser = async (req, res, next) => {
  try {
    await userServices.deleteUser(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  patchUser,
  removeUser,
};
