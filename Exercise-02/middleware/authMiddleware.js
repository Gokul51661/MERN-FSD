const jwt = require('jsonwebtoken');
const User = require('../model/userSchema');

function validateUserId(req, res, next) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
  return next();
}

async function protect(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) return res.status(401).json({ message: 'Not authorized, please login' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') return res.status(401).json({ message: 'Token expired, please login again' });
    if (error.name === 'JsonWebTokenError') return res.status(401).json({ message: 'Invalid token' });
    return next(error);
  }
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const message = roles.includes('ADMIN') ? 'Access denied: ADMIN role required' : 'Access denied';
      return res.status(403).json({ message });
    }
    return next();
  };
}

function ownProfileOrAdmin(req, res, next) {
  if (req.user.role === 'ADMIN' || String(req.user._id) === req.params.id) return next();
  return res.status(403).json({ message: 'Access denied: you can only access your own profile' });
}

module.exports = { protect, authorizeRoles, ownProfileOrAdmin, validateUserId };
