const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

// POST /auth/register - always creates a patient (any role in body is ignored)
const register = async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email and password are required', 400);
  }
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError('Invalid email', 400);
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters', 400);
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new AppError('Email already registered', 409);

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, phone, password: hashed, role: 'patient' });

  res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
};

// POST /auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError('Invalid email or password', 401);

  res.json({ success: true, token: signToken(user), user: publicUser(user) });
};

module.exports = { register, login };
