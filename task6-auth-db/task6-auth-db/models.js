// All SQL lives here. Every query uses ? placeholders, so user input is never pasted into SQL
// text and SQL injection is not possible.
const db = require('./db');
const { ApiError } = require('./errors');

const now = () => new Date().toISOString();
const isUnique = e => !!e && /UNIQUE constraint failed/i.test(e.message || '');

const q = {
  insertUser: db.prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)'),
  userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  userById: db.prepare('SELECT * FROM users WHERE id = ?'),

  insertHabit: db.prepare('INSERT INTO habits (user_id, text, done, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'),
  // AUTHORIZATION: every habit query also filters by user_id, so a user can only ever reach their own rows.
  habitForUser: db.prepare('SELECT * FROM habits WHERE id = ? AND user_id = ?'),
  updateHabit: db.prepare('UPDATE habits SET text = ?, done = ?, updated_at = ? WHERE id = ? AND user_id = ?'),
  deleteHabit: db.prepare('DELETE FROM habits WHERE id = ? AND user_id = ?')
};

// ---------------------------------------------------------------- users
function createUser({ name, email, passwordHash }) {
  try {
    const result = q.insertUser.run(name, email, passwordHash, now());
    return q.userById.get(Number(result.lastInsertRowid));
  } catch (e) {
    if (isUnique(e)) throw new ApiError(409, 'An account with that email already exists.');
    throw e;
  }
}
const findUserByEmail = email => q.userByEmail.get(email);
const findUserById = id => q.userById.get(id);
const publicUser = u => ({ id: Number(u.id), name: u.name, email: u.email });

// ---------------------------------------------------------------- habits
const toHabit = r => ({
  id: Number(r.id), text: r.text, done: r.done === 1,
  createdAt: r.created_at, updatedAt: r.updated_at
});

const escapeLike = s => s.replace(/[\\%_]/g, m => '\\' + m);

function listHabits(userId, { status, search }) {
  let sql = 'SELECT * FROM habits WHERE user_id = ?';
  const params = [userId];
  if (status === 'done') sql += ' AND done = 1';
  if (status === 'active') sql += ' AND done = 0';
  if (search) { sql += " AND text LIKE ? ESCAPE '\\'"; params.push('%' + escapeLike(search) + '%'); }
  sql += ' ORDER BY id';
  return db.prepare(sql).all(...params).map(toHabit);
}

function requireHabit(userId, id) {
  const row = q.habitForUser.get(id, userId);
  // 404 (not 403) when it belongs to someone else, so we don't reveal that the id exists
  if (!row) throw new ApiError(404, 'Habit ' + id + ' was not found.');
  return row;
}
const getHabit = (userId, id) => toHabit(requireHabit(userId, id));

function createHabit(userId, { text, done }) {
  try {
    const t = now();
    const result = q.insertHabit.run(userId, text, done ? 1 : 0, t, t);
    return toHabit(q.habitForUser.get(Number(result.lastInsertRowid), userId));
  } catch (e) {
    if (isUnique(e)) throw new ApiError(409, 'A habit called "' + text + '" already exists.');
    throw e;
  }
}

function saveHabit(userId, id, changes) {
  const current = requireHabit(userId, id);
  const text = changes.text !== undefined ? changes.text : current.text;
  const done = changes.done !== undefined ? (changes.done ? 1 : 0) : current.done;
  try {
    q.updateHabit.run(text, done, now(), id, userId);
  } catch (e) {
    if (isUnique(e)) throw new ApiError(409, 'A habit called "' + text + '" already exists.');
    throw e;
  }
  return toHabit(q.habitForUser.get(id, userId));
}

function deleteHabit(userId, id) {
  const result = q.deleteHabit.run(id, userId);
  if (result.changes === 0) throw new ApiError(404, 'Habit ' + id + ' was not found.');
}

module.exports = {
  createUser, findUserByEmail, findUserById, publicUser,
  listHabits, getHabit, createHabit, saveHabit, deleteHabit
};
