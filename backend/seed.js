// Creates sample doctors (one unavailable), doctor logins and an admin.
// Run: npm run seed. Passwords come from SEED_PASSWORD in .env (not hardcoded).
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Doctor = require('./src/models/Doctor');
require('./src/models/Appointment'); // loaded so its collection and indexes get created

const doctors = [
  { name: 'Dr. Asha Mehta', email: 'asha@medislot.test', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Rohan Shah', email: 'rohan@medislot.test', specialization: 'Dermatologist', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Priya Nair', email: 'priya@medislot.test', specialization: 'Pediatrician', consultationFee: 650, isAvailable: true },
  { name: 'Dr. Kiran Patel', email: 'kiran@medislot.test', specialization: 'Orthopedic', consultationFee: 1200, isAvailable: false },
];

const run = async () => {
  if (!process.env.SEED_PASSWORD) throw new Error('Set SEED_PASSWORD in .env first');
  await connectDB();
  const password = await bcrypt.hash(process.env.SEED_PASSWORD, 10);

  for (const d of doctors) {
    let user = await User.findOne({ email: d.email });
    if (!user) user = await User.create({ name: d.name, email: d.email, password, role: 'doctor' });

    const { email, ...profile } = d;
    await Doctor.updateOne({ user: user._id }, { $set: profile }, { upsert: true });
  }
  if (!(await User.findOne({ email: 'admin@medislot.test' }))) {
    await User.create({ name: 'Admin', email: 'admin@medislot.test', password, role: 'admin' });
  }

  // Make sure indexes (unique, partial) exist in the database
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  console.log('Seed complete');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
