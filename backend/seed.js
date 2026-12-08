// Creates sample doctors and an admin. Run once: npm run seed
// Passwords come from SEED_PASSWORD in .env (nothing is hardcoded).
require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Doctor = require('./src/models/Doctor');

const doctors = [
  { name: 'Dr. Asha Mehta', email: 'asha@medislot.test', specialization: 'General Physician', consultationFee: 500 },
  { name: 'Dr. Rohan Shah', email: 'rohan@medislot.test', specialization: 'Dermatologist', consultationFee: 800 },
  { name: 'Dr. Priya Nair', email: 'priya@medislot.test', specialization: 'Pediatrician', consultationFee: 650 },
];

const run = async () => {
  if (!process.env.SEED_PASSWORD) throw new Error('Set SEED_PASSWORD in .env first');
  await connectDB();
  const password = await bcrypt.hash(process.env.SEED_PASSWORD, 10);

  for (const d of doctors) {
    let user = await User.findOne({ email: d.email });
    if (!user) user = await User.create({ name: d.name, email: d.email, password, role: 'doctor' });
    const exists = await Doctor.findOne({ user: user._id });
    if (!exists) {
      await Doctor.create({
        user: user._id,
        name: d.name,
        specialization: d.specialization,
        consultationFee: d.consultationFee,
      });
    }
  }
  if (!(await User.findOne({ email: 'admin@medislot.test' }))) {
    await User.create({ name: 'Admin', email: 'admin@medislot.test', password, role: 'admin' });
  }
  console.log('Seed complete');
  process.exit(0);
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
