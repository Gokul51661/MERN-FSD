const jwt = require('jsonwebtoken');
const User = require('../model/userSchema');

async function protect(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized, please login' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') return res.status(401).json({ success: false, message: 'Token expired, please login again' });
    if (error.name === 'JsonWebTokenError') return res.status(401).json({ success: false, message: 'Invalid token' });
    return next(error);
  }
}
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const message = roles.includes('ADMIN') ? 'Access denied: ADMIN role required' : roles.includes('USER') ? 'Access denied: USER role required' : 'Access denied';
      return res.status(403).json({ success: false, message });
    }
    return next();
  };
}
module.exports = { protect, authorizeRoles };
