// Task 6: database + authentication + protected API
const express = require('express');
const path = require('path');
const authRoutes = require('./routes/auth');
const habitRoutes = require('./routes/habits');
const { requireAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3005;   // 3005 so it doesn't clash with Tasks 1-5

app.disable('x-powered-by');
app.use((req, res, next) => {            // a few basic security headers
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// API responses contain private data, so browsers and proxies must not cache them
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.use('/api/auth', authRoutes);                  // public: register, login (and /me, which checks the token itself)
app.use('/api/habits', requireAuth, habitRoutes);  // protected: nothing in here runs without a valid token

app.use('/api', (req, res) => {
  res.status(404).json({ error: { message: 'No such API route: ' + req.method + ' ' + req.originalUrl } });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'The request body is not valid JSON.' } });
  }
  if (err.status && err.status < 500) {
    if (err.status === 401) res.set('WWW-Authenticate', 'Bearer');
    return res.status(err.status).json({ error: { message: err.message } });
  }
  console.error(err);
  res.status(500).json({ error: { message: 'Something went wrong on the server.' } });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

module.exports = app;
