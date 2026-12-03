// Task 5: RESTful API + front end that uses it.
const express = require('express');
const path = require('path');
const store = require('./store');
const habitsRouter = require('./routes/habits');

const app = express();
const PORT = process.env.PORT || 3004;   // 3004 so it doesn't clash with Tasks 1-4

app.use(express.json({ limit: '10kb' }));                 // parse JSON request bodies
app.use(express.static(path.join(__dirname, 'public')));  // the front end

app.use('/api/habits', habitsRouter);

// Any other /api/... path gets a JSON 404 (not an HTML page)
app.use('/api', (req, res) => {
  res.status(404).json({ error: { message: 'No such API route: ' + req.method + ' ' + req.originalUrl } });
});

// One place that turns errors into JSON responses
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'The request body is not valid JSON.' } });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: { message: err.message } });
  }
  console.error(err);
  res.status(500).json({ error: { message: 'Something went wrong on the server.' } });
});

// Only start listening when run directly (tests import `app` without opening a port)
if (require.main === module) {
  store.reset(true);   // start with three sample habits
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

module.exports = app;
