// The data layer: an in-memory array plus all the rules for changing it.
// It knows nothing about HTTP, so it is easy to test. Errors carry the HTTP status they should produce.
// (Task 6 replaces this array with a real database.)

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let habits = [];
let nextId = 1;

function reset(withSeed) {
  habits = [];
  nextId = 1;
  if (withSeed) {
    ['Drink water', 'Read 20 minutes', 'Walk 15 minutes'].forEach(text => create({ text }));
    habits[0].done = true;
  }
}

// ---- validation helpers ----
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
function assertUnique(text, exceptId) {
  const clash = habits.some(h => h.id !== exceptId && h.text.toLowerCase() === text.toLowerCase());
  if (clash) throw new ApiError(409, 'A habit called "' + text + '" already exists.');
}
function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Request body must be a JSON object.');
}

// ---- CRUD ----
function list(query = {}) {
  const status = query.status || 'all';
  if (!['all', 'active', 'done'].includes(status)) throw new ApiError(400, '"status" must be all, active or done.');
  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
  return habits.filter(h =>
    (status === 'all' || (status === 'done' ? h.done : !h.done)) &&
    (!search || h.text.toLowerCase().includes(search))
  );
}

function find(id) {
  const h = habits.find(x => x.id === id);
  if (!h) throw new ApiError(404, 'Habit ' + id + ' was not found.');
  return h;
}

function create(body) {
  assertObject(body);
  const text = cleanText(body.text);
  const done = body.done === undefined ? false : cleanDone(body.done);
  assertUnique(text);
  const now = new Date().toISOString();
  const habit = { id: nextId++, text, done, createdAt: now, updatedAt: now };
  habits.push(habit);
  return habit;
}

// PUT replaces the whole resource, so both fields are required
function replace(id, body) {
  assertObject(body);
  const habit = find(id);
  const text = cleanText(body.text);
  const done = cleanDone(body.done);
  assertUnique(text, id);
  habit.text = text;
  habit.done = done;
  habit.updatedAt = new Date().toISOString();
  return habit;
}

// PATCH changes only the fields that were sent
function update(id, body) {
  assertObject(body);
  const habit = find(id);
  if (body.text === undefined && body.done === undefined) {
    throw new ApiError(400, 'Send at least one of "text" or "done".');
  }
  if (body.text !== undefined) {
    const text = cleanText(body.text);
    assertUnique(text, id);
    habit.text = text;
  }
  if (body.done !== undefined) habit.done = cleanDone(body.done);
  habit.updatedAt = new Date().toISOString();
  return habit;
}

function remove(id) {
  const habit = find(id);
  habits = habits.filter(h => h.id !== habit.id);
}

module.exports = { ApiError, reset, list, find, create, replace, update, remove };
