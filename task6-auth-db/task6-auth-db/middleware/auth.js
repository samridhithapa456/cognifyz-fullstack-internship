// Protects routes. Expects:   Authorization: Bearer <token>
// On success it sets req.user; otherwise it answers 401.
const jwt = require('jsonwebtoken');
const { JWT_SECRET, TOKEN_LIFETIME } = require('../config');
const { ApiError } = require('../errors');
const models = require('../models');

function signToken(user) {
  return jwt.sign({ sub: String(user.id) }, JWT_SECRET, { algorithm: 'HS256', expiresIn: TOKEN_LIFETIME });
}

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new ApiError(401, 'Sign in to continue.'));

  let payload;
  try {
    // Pin the algorithm so a token cannot choose a weaker one
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (e) {
    return next(new ApiError(401, e.name === 'TokenExpiredError'
      ? 'Your session has expired. Sign in again.'
      : 'Invalid sign-in token.'));
  }

  // Look the user up every time, so a deleted account stops working immediately
  const user = models.findUserById(Number(payload.sub));
  if (!user) return next(new ApiError(401, 'This account no longer exists.'));

  req.user = models.publicUser(user);
  next();
}

module.exports = { requireAuth, signToken };
