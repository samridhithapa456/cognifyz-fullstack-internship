// End-to-end tests over real HTTP. Needs `npm install` first (express, bcryptjs, jsonwebtoken).
process.env.DB_FILE = ':memory:';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-only-for-tests';
const jwt = require('jsonwebtoken');
const app = require('../server');

let failed = 0;
function expect(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(actual)));
}

const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port + '/api';
  const send = async (method, path, body, token, raw) => {
    const headers = {};
    if (body !== undefined || raw) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(base + path, { method, headers, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) });
    let json = null; try { json = await res.json(); } catch (e) {}
    return { status: res.status, json, headers: res.headers };
  };

  const asha = { name: 'Asha Rao', email: 'asha@example.com', password: 'Str0ng#Pass' };
  const bilal = { name: 'Bilal Khan', email: 'bilal@example.com', password: 'An0ther#Pass' };

  // ---- registration
  let r = await send('POST', '/auth/register', asha);
  expect('register -> 201 with token and user', [r.status, typeof r.json.token, r.json.user.email], [201, 'string', 'asha@example.com']);
  expect('response never includes the password or hash', JSON.stringify(r.json).includes('password'), false);
  const tokenA = r.json.token;
  r = await send('POST', '/auth/register', asha);
  expect('register duplicate email -> 409', r.status, 409);
  r = await send('POST', '/auth/register', { name: 'Weak One', email: 'w@example.com', password: 'weak' });
  expect('register weak password -> 400', r.status, 400);
  r = await send('POST', '/auth/register', bilal);
  const tokenB = r.json.token;

  // ---- login
  r = await send('POST', '/auth/login', { email: 'asha@example.com', password: 'Str0ng#Pass' });
  expect('login -> 200 with token', [r.status, typeof r.json.token], [200, 'string']);
  r = await send('POST', '/auth/login', { email: 'ASHA@example.com', password: 'Str0ng#Pass' });
  expect('login ignores email case', r.status, 200);
  const wrongPw = await send('POST', '/auth/login', { email: 'asha@example.com', password: 'Wrong#Pass1' });
  const noUser = await send('POST', '/auth/login', { email: 'nobody@example.com', password: 'Wrong#Pass1' });
  expect('wrong password -> 401', wrongPw.status, 401);
  expect('unknown email -> same 401 and same message', [noUser.status, noUser.json.error.message], [401, wrongPw.json.error.message]);
  expect('401 sends WWW-Authenticate', wrongPw.headers.get('www-authenticate'), 'Bearer');
  r = await send('POST', '/auth/login', {});
  expect('login with empty body -> 400', r.status, 400);

  // ---- who am I
  r = await send('GET', '/auth/me', undefined, tokenA);
  expect('/me with token -> user', [r.status, r.json.user.name], [200, 'Asha Rao']);

  // ---- protected routes
  r = await send('GET', '/habits');
  expect('habits without token -> 401', r.status, 401);
  r = await send('GET', '/habits', undefined, tokenA.slice(0, -3) + 'abc');
  expect('habits with tampered token -> 401', r.status, 401);
  const expired = jwt.sign({ sub: '1' }, process.env.JWT_SECRET, { expiresIn: -10 });
  r = await send('GET', '/habits', undefined, expired);
  expect('habits with expired token -> 401', [r.status, r.json.error.message], [401, 'Your session has expired. Sign in again.']);
  const wrongKey = jwt.sign({ sub: '1' }, 'some-other-secret');
  r = await send('GET', '/habits', undefined, wrongKey);
  expect('token signed with another secret -> 401', r.status, 401);
  const noneAlg = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') + '.' + Buffer.from('{"sub":"1"}').toString('base64url') + '.';
  r = await send('GET', '/habits', undefined, noneAlg);
  expect('unsigned (alg none) token -> 401', r.status, 401);
  r = await send('GET', '/habits', undefined, jwt.sign({ sub: '999' }, process.env.JWT_SECRET));
  expect('valid token for a user that does not exist -> 401', r.status, 401);
  r = await send('GET', '/habits', undefined, tokenA);
  expect('habits with token -> 200 empty list', [r.status, r.json], [200, []]);

  // ---- CRUD
  r = await send('POST', '/habits', { text: 'Stretch' }, tokenA);
  expect('create -> 201', [r.status, r.json.text, r.json.done], [201, 'Stretch', false]);
  const id = r.json.id;
  r = await send('POST', '/habits', { text: 'stretch' }, tokenA);
  expect('duplicate (any case) -> 409', r.status, 409);
  r = await send('POST', '/habits', { text: 'x' }, tokenA);
  expect('too short -> 400', r.status, 400);
  r = await send('POST', '/habits', undefined, tokenA, '{bad json');
  expect('malformed JSON -> 400', r.status, 400);
  r = await send('PATCH', '/habits/' + id, { done: true }, tokenA);
  expect('PATCH -> 200', [r.status, r.json.done], [200, true]);
  r = await send('PUT', '/habits/' + id, { text: 'Stretch 10 min', done: false }, tokenA);
  expect('PUT -> 200', [r.status, r.json.text], [200, 'Stretch 10 min']);

  // ---- authorization between two accounts
  r = await send('GET', '/habits', undefined, tokenB);
  expect("Bilal's list does not include Asha's habit", r.json, []);
  r = await send('GET', '/habits/' + id, undefined, tokenB);
  expect("Bilal reading Asha's habit -> 404", r.status, 404);
  r = await send('PATCH', '/habits/' + id, { done: true }, tokenB);
  expect("Bilal changing Asha's habit -> 404", r.status, 404);
  r = await send('DELETE', '/habits/' + id, undefined, tokenB);
  expect("Bilal deleting Asha's habit -> 404", r.status, 404);
  r = await send('GET', '/habits/' + id, undefined, tokenA);
  expect("Asha's habit is still there", [r.status, r.json.text], [200, 'Stretch 10 min']);

  // ---- delete + misc
  r = await send('DELETE', '/habits/' + id, undefined, tokenA);
  expect('DELETE -> 204', r.status, 204);
  r = await send('GET', '/habits/' + id, undefined, tokenA);
  expect('GET after delete -> 404', r.status, 404);
  r = await send('GET', '/habits/abc', undefined, tokenA);
  expect('non-numeric id -> 400', r.status, 400);
  r = await send('GET', '/nothing');
  expect('unknown API route -> JSON 404', [r.status, typeof r.json.error.message], [404, 'string']);
  r = await send('GET', '/habits', undefined, tokenA);
  expect('API responses are not cacheable', r.headers.get('cache-control'), 'no-store');

  console.log(failed ? '\n' + failed + ' test(s) failed' : '\napi: all tests passed');
  server.close();
  process.exit(failed ? 1 : 0);
});
