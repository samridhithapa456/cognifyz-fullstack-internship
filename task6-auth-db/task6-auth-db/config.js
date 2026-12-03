// Settings. In real projects the secret comes from an environment variable and is never committed to Git.
//   PowerShell:  $env:JWT_SECRET="a-long-random-string"; npm start
const crypto = require('crypto');

let secret = process.env.JWT_SECRET;
if (!secret) {
  // Safe default: a random secret that lives only as long as the server process.
  // Everyone is signed out when the server restarts. Set JWT_SECRET to keep sessions across restarts.
  secret = crypto.randomBytes(32).toString('hex');
  if (process.env.NODE_ENV !== 'test') {
    console.warn('JWT_SECRET is not set. Using a temporary secret, so sign-ins end when the server restarts.');
  }
}

module.exports = {
  JWT_SECRET: secret,
  TOKEN_LIFETIME: '2h',
  BCRYPT_ROUNDS: 10
};
