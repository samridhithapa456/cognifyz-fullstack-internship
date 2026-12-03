// Every route here runs behind requireAuth (see server.js), so req.user is always set.
// Each handler passes req.user.id to the model, which only touches that user's rows.
const express = require('express');
const { ApiError } = require('../errors');
const validate = require('../validation');
const models = require('../models');

const router = express.Router();

function parseId(raw) {
  if (!/^\d+$/.test(raw)) throw new ApiError(400, 'The id in the URL must be a whole number.');
  return Number(raw);
}

router.get('/', (req, res) => {
  res.json(models.listHabits(req.user.id, validate.habitFilter(req.query)));
});

router.get('/:id', (req, res) => {
  res.json(models.getHabit(req.user.id, parseId(req.params.id)));
});

router.post('/', (req, res) => {
  const habit = models.createHabit(req.user.id, validate.habitCreate(req.body));
  res.status(201).location('/api/habits/' + habit.id).json(habit);
});

router.put('/:id', (req, res) => {
  res.json(models.saveHabit(req.user.id, parseId(req.params.id), validate.habitReplace(req.body)));
});

router.patch('/:id', (req, res) => {
  res.json(models.saveHabit(req.user.id, parseId(req.params.id), validate.habitPatch(req.body)));
});

router.delete('/:id', (req, res) => {
  models.deleteHabit(req.user.id, parseId(req.params.id));
  res.status(204).end();
});

module.exports = router;
