// Owner: Rithwik Reddy (252U1R9059) - Central error handling middleware

// Custom error class so controllers and middleware can throw HTTP status errors cleanly
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Catch requests to undefined endpoints
const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Central error handler returning consistent { "message": "..." } JSON responses
const errorHandler = (err, req, res, next) => {
  // Handle malformed JSON request bodies
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON format in request body' });
  }

  // Handle invalid MongoDB ObjectId casts
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }

  // Handle Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  // Handle MongoDB duplicate key errors (e.g., duplicate email or vehicleNumber)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || {}).join(', ') || 'field';
    return res.status(409).json({ message: `Duplicate value for ${duplicateFields}` });
  }

  // Handle JWT errors if thrown outside authMiddleware
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  // Handle known operational errors created with AppError
  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Unexpected server error
  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Internal server error' });
};

module.exports = { AppError, notFound, errorHandler };

