// Maps HTTP requests to store functions.
//   GET    /api/habits        list (optional ?status=done|active and ?search=text)
//   GET    /api/habits/:id    read one
//   POST   /api/habits        create          -> 201 + Location header
//   PUT    /api/habits/:id    replace         (text and done both required)
//   PATCH  /api/habits/:id    partial update  (text and/or done)
//   DELETE /api/habits/:id    delete          -> 204 (no body)
const express = require('express');
const store = require('../store');

const router = express.Router();

function parseId(raw) {
  if (!/^\d+$/.test(raw)) throw new store.ApiError(400, 'The id in the URL must be a whole number.');
  return Number(raw);
}

router.get('/', (req, res) => {
  res.json(store.list(req.query));
});

router.get('/:id', (req, res) => {
  res.json(store.find(parseId(req.params.id)));
});

router.post('/', (req, res) => {
  const habit = store.create(req.body);
  res.status(201).location('/api/habits/' + habit.id).json(habit);
});

router.put('/:id', (req, res) => {
  res.json(store.replace(parseId(req.params.id), req.body));
});

router.patch('/:id', (req, res) => {
  res.json(store.update(parseId(req.params.id), req.body));
});

router.delete('/:id', (req, res) => {
  store.remove(parseId(req.params.id));
  res.status(204).end();
});

module.exports = router;
