const AppError = require('../utils/AppError');

// Usage: authorize('doctor', 'admin') - must run after authGuard
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    throw new AppError('You do not have permission to perform this action', 403);
  }
  next();
};

module.exports = authorize;
