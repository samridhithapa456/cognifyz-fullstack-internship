// Run with: npm test
const V = require('../js/validators.js');
let failed = 0;
function expect(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(actual)));
}
const today = new Date('2026-12-02T00:00:00');
const empty = (m) => m === '';

expect('valid name', empty(V.checkName('Samridhi Thapa')), true);
expect('name with digits rejected', empty(V.checkName('Sam123')), false);
expect('valid username', empty(V.checkUsername('sam_dev1')), true);
expect('username starting with digit rejected', empty(V.checkUsername('1sam')), false);
expect('reserved username rejected', empty(V.checkUsername('Admin')), false);
expect('valid email', empty(V.checkEmail('a@b.co')), true);
expect('bad email rejected', empty(V.checkEmail('a@b')), false);
expect('adult dob ok', empty(V.checkDob('2000-05-10', today)), true);
expect('under 16 rejected', empty(V.checkDob('2012-01-01', today)), false);
expect('turns 16 tomorrow rejected', empty(V.checkDob('2010-12-03', today)), false);
expect('turns 16 today ok', empty(V.checkDob('2010-12-02', today)), true);
expect('future dob rejected', empty(V.checkDob('2030-01-01', today)), false);

expect('strong password ok', empty(V.checkPassword('Tr1cky#Pass', {})), true);
expect('short password rejected', empty(V.checkPassword('Ab1!', {})), false);
expect('no symbol rejected', empty(V.checkPassword('Password123', {})), false);
expect('common password rejected', empty(V.checkPassword('Password123', {})), false);
expect('common with all classes rejected', V.checkPassword('Passw0rd', {}) !== '', true);
expect('contains username rejected', empty(V.checkPassword('Sam_dev1!Xx', { username: 'sam_dev1' })), false);
expect('contains email name rejected', empty(V.checkPassword('Priya#2026a', { email: 'priya@x.com' })), false);
expect('confirm mismatch', empty(V.checkConfirm('a', 'b')), false);
expect('confirm match', empty(V.checkConfirm('a', 'a')), true);

expect('strength empty', V.passwordStrength('', {}).score, 0);
expect('strength short', V.passwordStrength('abc', {}).score <= 1, true);
expect('strength strong', V.passwordStrength('Tr1cky#Pass-2026', {}).score, 4);
expect('strength capped when common', V.passwordStrength('Passw0rd', {}).score <= 1, true);
expect('strength capped when personal', V.passwordStrength('Sam_dev1!Xx9Long', { username: 'sam_dev1' }).score <= 1, true);

console.log(failed ? '\n' + failed + ' test(s) failed' : '\nAll tests passed');
process.exit(failed ? 1 : 0);
