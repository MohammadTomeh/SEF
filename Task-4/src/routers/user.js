const express = require('express');
const User = require('../models/user');
const Expense = require('../models/expense');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/users', async (req, res) => {
  try {
    const { username, email, password, age, monthlyBudget } = req.body;
    const user = new User({ username, email, password, age, monthlyBudget });
    await user.save();
    const token = await user.generateToken();
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(err.code === 11000 ? 409 : 400).json({ error: err.code === 11000 ? 'Email already in use' : 'Invalid user data' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const user = await User.findByCredentials(req.body.email, req.body.password);
    const token = await user.generateToken();
    res.json({ user, token });
  } catch {
    res.status(400).json({ error: 'Unable to login' });
  }
});

router.get('/profile', auth, (req, res) => res.json(req.user));

router.patch('/profile', auth, async (req, res) => {
  const allowed = ['username', 'age', 'monthlyBudget', 'password'];
  const updates = Object.keys(req.body);
  if (!updates.length || !updates.every(key => allowed.includes(key))) {
    return res.status(400).json({ error: 'Invalid updates' });
  }
  try {
    updates.forEach(key => { req.user[key] = req.body[key]; });
    await req.user.save();
    res.json(req.user);
  } catch {
    res.status(400).json({ error: 'Invalid profile data' });
  }
});

router.delete('/profile', auth, async (req, res) => {
  try {
    await Expense.deleteMany({ owner: req.user._id });
    await req.user.deleteOne();
    res.json(req.user);
  } catch {
    res.status(500).json({ error: 'Unable to delete profile' });
  }
});

router.delete('/logout', auth, async (req, res) => {
  try {
    req.user.tokens = req.user.tokens.filter(token => token !== req.token);
    await req.user.save();
    res.sendStatus(200);
  } catch {
    res.status(500).json({ error: 'Unable to log out' });
  }
});

router.delete('/logoutAll', auth, async (req, res) => {
  try {
    req.user.tokens = [];
    await req.user.save();
    res.sendStatus(200);
  } catch {
    res.status(500).json({ error: 'Unable to log out' });
  }
});

module.exports = router;
