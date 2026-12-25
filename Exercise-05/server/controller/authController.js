const authServices = require('../service/authServices');
const { generateToken, getCookieOptions } = require('../utils/generateToken');

async function register(req, res, next) {
  try {
    const { name, email, password, age } = req.body || {};

    if (!name || !email || !password || age === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: [
          { message: 'Name, email, password, and age are required' },
        ],
      });
    }

    const user = await authServices.registerUser({ name, email, password, age });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: user,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const result = await authServices.loginUser(email, password);

    if (result.notFound) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email',
      });
    }

    if (result.invalidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password',
      });
    }

    const token = generateToken(result.user._id);
    res.cookie('token', token, getCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result.user,
      user: result.user,
    });
  } catch (error) {
    return next(error);
  }
}

function logout(_req, res) {
  res.clearCookie('token', getCookieOptions());
  return res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
}

function me(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Current user fetched successfully',
    data: req.user,
    user: req.user,
  });
}

module.exports = {
  register,
  login,
  logout,
  me,
};
