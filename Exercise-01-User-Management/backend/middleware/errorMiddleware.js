class AppError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const notFoundHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, _req, res, _next) => {
  const isProduction = process.env.NODE_ENV === 'production';

  // Operational AppError thrown by service/controller/middleware
  if (err instanceof AppError) {
    const response = {
      success: false,
      message: err.message,
    };

    if (Array.isArray(err.errors) && err.errors.length > 0) {
      response.errors = err.errors;
    }

    return res.status(err.statusCode).json(response);
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: ['Invalid JSON payload'],
    });
  }

  // Mongoose duplicate key error (E11000)
  if (err.code === 11000) {
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'email';
    const message =
      duplicateField === 'email'
        ? 'Email already exists'
        : `Duplicate value for ${duplicateField}`;

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Mongoose ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: ['Invalid user ID format'],
    });
  }

  // Unexpected error
  if (!isProduction) {
    console.error('Unhandled error:', err.message);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
