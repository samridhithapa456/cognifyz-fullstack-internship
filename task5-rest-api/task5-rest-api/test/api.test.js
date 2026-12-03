// End-to-end tests: starts the real Express app on a random port and sends real HTTP requests.
// Needs `npm install` first (express must be installed).
const store = require('../store');
const app = require('../server');
let failed = 0;
function expect(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(actual)));
}

store.reset(true);
const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port + '/api/habits';
  const send = async (method, url, body, raw) => {
    const res = await fetch(url, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) });
    let json = null; try { json = await res.json(); } catch (e) {}
    return { status: res.status, json, location: res.headers.get('location') };
  };

  let r = await send('GET', base);
  expect('GET list -> 200 with 3 items', [r.status, r.json.length], [200, 3]);
  r = await send('GET', base + '?status=done');
  expect('GET ?status=done -> 1 item', r.json.length, 1);
  r = await send('POST', base, { text: 'Stretch' });
  expect('POST -> 201', r.status, 201);
  expect('POST sets Location header', r.location, '/api/habits/4');
  r = await send('POST', base, { text: 'Stretch' });
  expect('POST duplicate -> 409', r.status, 409);
  r = await send('POST', base, { text: 'x' });
  expect('POST too short -> 400 with message', [r.status, typeof r.json.error.message], [400, 'string']);
  r = await send('POST', base, undefined, '{bad json');
  expect('POST malformed JSON -> 400', r.status, 400);
  r = await send('GET', base + '/4');
  expect('GET one -> 200', [r.status, r.json.text], [200, 'Stretch']);
  r = await send('GET', base + '/999');
  expect('GET missing -> 404', r.status, 404);
  r = await send('GET', base + '/abc');
  expect('GET non-numeric id -> 400', r.status, 400);
  r = await send('PATCH', base + '/4', { done: true });
  expect('PATCH -> 200 done', [r.status, r.json.done], [200, true]);
  r = await send('PUT', base + '/4', { text: 'Stretch 10 min', done: false });
  expect('PUT -> 200 replaced', [r.status, r.json.text, r.json.done], [200, 'Stretch 10 min', false]);
  r = await send('DELETE', base + '/4');
  expect('DELETE -> 204 no body', [r.status, r.json], [204, null]);
  r = await send('GET', base + '/4');
  expect('GET after delete -> 404', r.status, 404);
  r = await send('GET', 'http://localhost:' + server.address().port + '/api/nothing');
  expect('unknown API route -> JSON 404', [r.status, typeof r.json.error.message], [404, 'string']);

  console.log(failed ? '\n' + failed + ' test(s) failed' : '\napi: all tests passed');
  server.close();
  process.exit(failed ? 1 : 0);
});
