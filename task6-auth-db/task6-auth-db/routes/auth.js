//   POST /api/auth/register  { name, email, password } -> 201 { token, user }
//   POST /api/auth/login     { email, password }       -> 200 { token, user }
//   GET  /api/auth/me        (needs token)             -> 200 { user }
const express = require('express');
const bcrypt = require('bcryptjs');
const { BCRYPT_ROUNDS } = require('../config');
const { ApiError } = require('../errors');
const validate = require('../validation');
const models = require('../models');
const { requireAuth, signToken } = require('../middleware/auth');

const router = express.Router();

// Express 4 does not catch errors thrown inside async handlers, so wrap them
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Compared against when the email is unknown, so "no such user" and "wrong password" take the same time
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

router.post('/register', wrap(async (req, res) => {
  const { name, email, password } = validate.registration(req.body);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);     // salted, slow hash. The password itself is never stored.
  const user = models.createUser({ name, email, passwordHash });       // throws 409 if the email is taken
  res.status(201).json({ token: signToken(user), user: models.publicUser(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const { email, password } = validate.login(req.body);
  const user = models.findUserByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password.');   // same message for both cases
  res.json({ token: signToken(user), user: models.publicUser(user) });
}));

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
