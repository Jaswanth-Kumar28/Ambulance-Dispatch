// Owner: Jashwanth (252U1R9026) - Role-based authorization middleware (Access rule)

const { AppError } = require('./errorMiddleware');

// Access rule: allow only users with the specified roles (e.g., "dispatcher")
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authorized, login required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: only a dispatcher can perform this action', 403));
    }

    next();
  };
};

// Convenience middleware specifically for dispatcher-only endpoints
const requireDispatcher = authorizeRoles('dispatcher');

module.exports = { authorizeRoles, requireDispatcher };

