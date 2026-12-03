// Tests the database layer and the validation rules. No server needed.
process.env.DB_FILE = ':memory:';
process.env.NODE_ENV = 'test';
const models = require('../models');
const validate = require('../validation');

let failed = 0;
function expect(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(actual)));
}
const status = fn => { try { fn(); return 'no error'; } catch (e) { return e.status || 'other: ' + e.message; } };

// ---- users
const a = models.createUser({ name: 'Asha', email: 'asha@example.com', passwordHash: 'hash-a' });
const b = models.createUser({ name: 'Bilal', email: 'bilal@example.com', passwordHash: 'hash-b' });
expect('users get ids', [a.id, b.id], [1, 2]);
expect('duplicate email -> 409', status(() => models.createUser({ name: 'X', email: 'asha@example.com', passwordHash: 'h' })), 409);
expect('email match ignores case', status(() => models.createUser({ name: 'X', email: 'ASHA@example.com', passwordHash: 'h' })), 409);
expect('find by email', models.findUserByEmail('bilal@example.com').name, 'Bilal');
expect('publicUser hides the hash', Object.keys(models.publicUser(a)), ['id', 'name', 'email']);

// ---- habits belong to a user
const h1 = models.createHabit(a.id, { text: 'Drink water', done: false });
models.createHabit(a.id, { text: 'Read 20 minutes', done: true });
expect('create returns habit shape', [h1.id, h1.text, h1.done], [1, 'Drink water', false]);
expect('list is scoped to the user', [models.listHabits(a.id, { status: 'all', search: '' }).length, models.listHabits(b.id, { status: 'all', search: '' }).length], [2, 0]);
expect('duplicate in same account (any case) -> 409', status(() => models.createHabit(a.id, { text: 'DRINK WATER', done: false })), 409);
expect('same text in another account is fine', status(() => models.createHabit(b.id, { text: 'Drink water', done: false })), 'no error');

// ---- authorization: one user can never reach another user's rows
expect('other user GET -> 404', status(() => models.getHabit(b.id, h1.id)), 404);
expect('other user PATCH -> 404', status(() => models.saveHabit(b.id, h1.id, { done: true })), 404);
expect('other user DELETE -> 404', status(() => models.deleteHabit(b.id, h1.id)), 404);
expect('habit untouched after those attempts', models.getHabit(a.id, h1.id).done, false);

// ---- update / filter / search / delete
expect('PATCH done', models.saveHabit(a.id, h1.id, { done: true }).done, true);
expect('PATCH keeps text', models.getHabit(a.id, h1.id).text, 'Drink water');
expect('rename to existing name -> 409', status(() => models.saveHabit(a.id, h1.id, { text: 'read 20 minutes' })), 409);
expect('filter done', models.listHabits(a.id, { status: 'done', search: '' }).length, 2);
expect('filter active', models.listHabits(a.id, { status: 'active', search: '' }).length, 0);
expect('search is case-insensitive', models.listHabits(a.id, { status: 'all', search: 'READ' }).length, 1);
expect('search treats % literally', models.listHabits(a.id, { status: 'all', search: '%' }).length, 0);

const evil = "x'); DROP TABLE habits;--";
models.createHabit(a.id, { text: evil, done: false });
expect('SQL injection text is stored as plain text', models.listHabits(a.id, { status: 'all', search: 'drop table' }).length, 1);
expect('habits table still exists', models.listHabits(a.id, { status: 'all', search: '' }).length, 3);

models.deleteHabit(a.id, h1.id);
expect('delete removes it', status(() => models.getHabit(a.id, h1.id)), 404);
expect('delete again -> 404', status(() => models.deleteHabit(a.id, h1.id)), 404);

// ---- validation
expect('register: valid', validate.registration({ name: 'Priya Sharma', email: ' Priya@Example.com ', password: 'Str0ng#Pass' }).email, 'priya@example.com');
expect('register: weak password -> 400', status(() => validate.registration({ name: 'Priya', email: 'p@x.com', password: 'weak' })), 400);
expect('register: bad email -> 400', status(() => validate.registration({ name: 'Priya', email: 'nope', password: 'Str0ng#Pass' })), 400);
expect('register: digits in name -> 400', status(() => validate.registration({ name: 'P1', email: 'p@x.com', password: 'Str0ng#Pass' })), 400);
expect('register: 73-byte password -> 400', status(() => validate.registration({ name: 'Priya', email: 'p@x.com', password: 'Aa1!' + 'x'.repeat(69) })), 400);
expect('register: password not a string -> 400', status(() => validate.registration({ name: 'Priya', email: 'p@x.com', password: 12345678 })), 400);
expect('login: missing password -> 400', status(() => validate.login({ email: 'a@b.com' })), 400);
expect('habit: too short -> 400', status(() => validate.habitCreate({ text: 'x' })), 400);
expect('habit PATCH: empty -> 400', status(() => validate.habitPatch({})), 400);
expect('habit PUT: needs done -> 400', status(() => validate.habitReplace({ text: 'Okay' })), 400);
expect('filter: bad status -> 400', status(() => validate.habitFilter({ status: 'x' })), 400);

console.log(failed ? '\n' + failed + ' test(s) failed' : '\ndb + validation: all tests passed');
process.exit(failed ? 1 : 0);
