const authServices = require('../service/authServices');
const { generateToken, cookieOptions } = require('../utils/generateToken');
async function register(req, res, next) {
  try {
    const { name, email, password, age } = req.body || {};
    if (!name || !email || !password || age === undefined) return res.status(400).json({ success: false, message: 'Validation failed', errors: [{ message: 'Name, email, password, and age are required' }] });
    const user = await authServices.register({ name, email, password, age });
    return res.status(201).json({ success: true, message: 'User registered successfully', user });
  } catch (error) { return next(error); }
}
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });
    const result = await authServices.login(email, password);
    if (result.missingUser) return res.status(404).json({ success: false, message: 'User not found with this email' });
    if (result.incorrectPassword) return res.status(401).json({ success: false, message: 'Incorrect password' });
    res.cookie('token', generateToken(result.user._id), cookieOptions());
    return res.status(200).json({ success: true, message: 'Login successful', user: result.user });
  } catch (error) { return next(error); }
}
function logout(_req, res) { res.clearCookie('token', cookieOptions()); return res.status(200).json({ success: true, message: 'Logout successful' }); }
function me(req, res) { return res.status(200).json({ success: true, message: 'Current user fetched successfully', user: req.user }); }
module.exports = { register, login, logout, me };
