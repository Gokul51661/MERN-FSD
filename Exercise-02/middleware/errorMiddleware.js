function notFound(req, res, next) {
  const error = new Error('Route not found');
  error.status = 404;
  next(error);
}

function errorHandler(error, _req, res, _next) {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  if (error.code === 11000) return res.status(409).json({ message: 'Email already exists' });
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid user id' });
  if (error.name === 'JsonWebTokenError') return res.status(401).json({ message: 'Invalid token' });
  if (error.name === 'TokenExpiredError') return res.status(401).json({ message: 'Token expired, please login again' });
  const status = error.status || 500;
  const message = status === 500 ? 'Internal server error' : error.message;
  return res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
