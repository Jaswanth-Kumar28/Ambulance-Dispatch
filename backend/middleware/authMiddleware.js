// Owner: Jashwanth (252U1R9026) - JWT authentication middleware

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorMiddleware');

// Verify Bearer JWT token and attach the logged-in user to req.user
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Not authorized, missing or invalid Bearer token', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError('Not authorized, token missing', 401));
    }

    if (!process.env.JWT_SECRET) {
      return next(new AppError('JWT_SECRET is not configured on the server', 500));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('Not authorized, user no longer exists', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError('Not authorized, invalid or expired token', 401));
    }
    next(error);
  }
};

module.exports = { protect };

