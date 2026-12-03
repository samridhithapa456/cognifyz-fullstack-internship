// Checks and cleans everything that arrives from a client. Throws ApiError(400) with a clear message.
const { ApiError } = require('./errors');

function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }
}

// ---------- habits ----------
function cleanText(text) {
  if (typeof text !== 'string') throw new ApiError(400, '"text" must be a string.');
  const t = text.trim();
  if (t.length < 2 || t.length > 40) throw new ApiError(400, '"text" must be 2 to 40 characters.');
  return t;
}
function cleanDone(done) {
  if (typeof done !== 'boolean') throw new ApiError(400, '"done" must be true or false.');
  return done;
}
function habitCreate(body) {
  assertObject(body);
  return { text: cleanText(body.text), done: body.done === undefined ? false : cleanDone(body.done) };
}
function habitReplace(body) {              // PUT: both fields required
  assertObject(body);
  return { text: cleanText(body.text), done: cleanDone(body.done) };
}
function habitPatch(body) {                // PATCH: at least one field
  assertObject(body);
  if (body.text === undefined && body.done === undefined) {
    throw new ApiError(400, 'Send at least one of "text" or "done".');
  }
  const changes = {};
  if (body.text !== undefined) changes.text = cleanText(body.text);
  if (body.done !== undefined) changes.done = cleanDone(body.done);
  return changes;
}
function habitFilter(query) {
  const status = query.status || 'all';
  if (!['all', 'active', 'done'].includes(status)) throw new ApiError(400, '"status" must be all, active or done.');
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 40) : '';
  return { status, search };
}

// ---------- accounts ----------
function cleanEmail(email) {
  if (typeof email !== 'string') throw new ApiError(400, 'Enter your email address.');
  const e = email.trim().toLowerCase();
  if (e.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw new ApiError(400, 'Enter a valid email address.');
  return e;
}

function passwordProblems(pw) {
  const missing = [];
  if (pw.length < 8) missing.push('at least 8 characters');
  if (!/[A-Z]/.test(pw)) missing.push('an uppercase letter');
  if (!/[a-z]/.test(pw)) missing.push('a lowercase letter');
  if (!/[0-9]/.test(pw)) missing.push('a number');
  if (!/[^A-Za-z0-9]/.test(pw)) missing.push('a symbol');
  return missing;
}

function registration(body) {
  assertObject(body);
  if (typeof body.name !== 'string' || !/^\p{L}[\p{L} .'-]{1,49}$/u.test(body.name.trim())) {
    throw new ApiError(400, 'Name must be 2 to 50 letters. Spaces, dots, hyphens and apostrophes are allowed.');
  }
  const email = cleanEmail(body.email);
  if (typeof body.password !== 'string') throw new ApiError(400, 'Choose a password.');
  if (Buffer.byteLength(body.password) > 72) throw new ApiError(400, 'Password must be 72 bytes or fewer.');  // bcrypt only reads 72 bytes
  const missing = passwordProblems(body.password);
  if (missing.length) throw new ApiError(400, 'Password needs: ' + missing.join(', ') + '.');
  return { name: body.name.trim(), email, password: body.password };
}

function login(body) {
  assertObject(body);
  if (typeof body.email !== 'string' || typeof body.password !== 'string' || !body.email || !body.password) {
    throw new ApiError(400, 'Enter your email and password.');
  }
  if (body.email.length > 100 || body.password.length > 200) throw new ApiError(400, 'Email or password is too long.');
  return { email: body.email.trim().toLowerCase(), password: body.password };
}

module.exports = { habitCreate, habitReplace, habitPatch, habitFilter, registration, login, passwordProblems, cleanEmail };
