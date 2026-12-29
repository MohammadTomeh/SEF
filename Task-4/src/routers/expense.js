const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/expense');
const auth = require('../middleware/auth');
const router = express.Router();
const allowed = ['title', 'amount', 'category', 'notes', 'isPaid'];
const filter = req => ({ _id: req.params.id, owner: req.user._id });
const validId = req => mongoose.isObjectIdOrHexString(req.params.id);

router.post('/expenses', auth, async (req, res) => {
  try {
    const expense = new Expense({ ...req.body, owner: req.user._id });
    await expense.save();
    res.status(201).json(expense);
  } catch {
    res.status(400).json({ error: 'Invalid expense data' });
  }
});

router.get('/expenses', auth, async (req, res) => {
  try {
    const expenses = await Expense.find({ owner: req.user._id });
    res.json(expenses);
  } catch {
    res.status(500).json({ error: 'Unable to fetch expenses' });
  }
});

router.get('/expenses/:id', auth, async (req, res) => {
  if (!validId(req)) return res.status(404).json({ error: 'Expense not found' });
  try {
    const expense = await Expense.findOne(filter(req));
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch {
    res.status(500).json({ error: 'Unable to fetch expense' });
  }
});

router.patch('/expenses/:id', auth, async (req, res) => {
  if (!validId(req)) return res.status(404).json({ error: 'Expense not found' });
  try {
    const updates = Object.keys(req.body);
    if (!updates.length || !updates.every(key => allowed.includes(key))) {
      // Preserve the same 404 for inaccessible records, regardless of payload.
      if (!(await Expense.exists(filter(req)))) {
        return res.status(404).json({ error: 'Expense not found' });
      }
      return res.status(400).json({ error: 'Invalid updates' });
    }
    const expense = await Expense.findOneAndUpdate(filter(req),
      { $set: req.body }, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch {
    res.status(400).json({ error: 'Invalid expense data' });
  }
});

router.delete('/expenses/:id', auth, async (req, res) => {
  if (!validId(req)) return res.status(404).json({ error: 'Expense not found' });
  try {
    const expense = await Expense.findOneAndDelete(filter(req));
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch {
    res.status(500).json({ error: 'Unable to delete expense' });
  }
});

module.exports = router;
