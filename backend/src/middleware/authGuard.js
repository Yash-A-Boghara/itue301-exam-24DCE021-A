const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Verifies "Authorization: Bearer <token>" and sets req.user = { id, role }
const authGuard = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication token missing', 401);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    throw new AppError(message, 401);
  }
};

module.exports = authGuard;
