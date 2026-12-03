// Tests for the data rules (no server needed).
const store = require('../store');
let failed = 0;
function expect(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(actual)));
}
function status(fn) { try { fn(); return 'no error'; } catch (e) { return e.status || 'other:' + e.message; } }

store.reset(true);
expect('seed has 3 habits', store.list().length, 3);
expect('filter done', store.list({ status: 'done' }).length, 1);
expect('filter active', store.list({ status: 'active' }).length, 2);
expect('search is case-insensitive', store.list({ search: 'WATER' }).length, 1);
expect('bad status filter -> 400', status(() => store.list({ status: 'x' })), 400);

const h = store.create({ text: '  Stretch  ' });
expect('create trims text', h.text, 'Stretch');
expect('create gives next id', h.id, 4);
expect('create defaults done=false', h.done, false);
expect('create too short -> 400', status(() => store.create({ text: 'x' })), 400);
expect('create too long -> 400', status(() => store.create({ text: 'a'.repeat(41) })), 400);
expect('create non-string -> 400', status(() => store.create({ text: 5 })), 400);
expect('create bad done -> 400', status(() => store.create({ text: 'Okay', done: 'yes' })), 400);
expect('create duplicate (case-insensitive) -> 409', status(() => store.create({ text: 'STRETCH' })), 409);
expect('create with no body -> 400', status(() => store.create(undefined)), 400);

expect('find existing', store.find(4).text, 'Stretch');
expect('find missing -> 404', status(() => store.find(99)), 404);

expect('PUT replaces both fields', store.replace(4, { text: 'Stretch 10 min', done: true }).done, true);
expect('PUT missing done -> 400', status(() => store.replace(4, { text: 'Fine text' })), 400);
expect('PUT duplicate of another -> 409', status(() => store.replace(4, { text: 'Drink water', done: false })), 409);
expect('PUT same text on itself ok', status(() => store.replace(4, { text: 'Stretch 10 min', done: false })), 'no error');
expect('PUT missing id -> 404', status(() => store.replace(99, { text: 'Fine text', done: false })), 404);

expect('PATCH only done keeps text', store.update(4, { done: true }).text, 'Stretch 10 min');
expect('PATCH empty body -> 400', status(() => store.update(4, {})), 400);
expect('PATCH bad done -> 400', status(() => store.update(4, { done: 1 })), 400);
expect('PATCH updates updatedAt', store.find(4).updatedAt >= store.find(4).createdAt, true);

store.remove(4);
expect('delete removes it', status(() => store.find(4)), 404);
expect('delete missing -> 404', status(() => store.remove(4)), 404);
expect('ids are not reused', store.create({ text: 'New one' }).id, 5);

console.log(failed ? '\n' + failed + ' test(s) failed' : '\nstore: all tests passed');
process.exit(failed ? 1 : 0);
