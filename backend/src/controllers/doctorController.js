const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const { isObjectId } = require('../utils/helpers');

// GET /doctors
const getDoctors = async (req, res) => {
  const doctors = await Doctor.find().select('-user').sort('name');
  res.json(doctors);
};

// PATCH /doctors/:id - doctor edits own profile, admin edits any
const updateDoctor = async (req, res) => {
  if (!isObjectId(req.params.id)) throw new AppError('Invalid doctor id', 400);

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError('Doctor not found', 404);

  if (req.user.role === 'doctor' && String(doctor.user) !== req.user.id) {
    throw new AppError('You can only update your own profile', 403);
  }

  const { specialization, consultationFee } = req.body;

  if (specialization !== undefined) {
    if (typeof specialization !== 'string' || !specialization.trim()) {
      throw new AppError('Invalid specialization', 400);
    }
    doctor.specialization = specialization.trim();
  }
  if (consultationFee !== undefined) {
    if (typeof consultationFee !== 'number' || consultationFee < 0) {
      throw new AppError('Consultation fee must be a non-negative number', 400);
    }
    doctor.consultationFee = consultationFee;
  }

  await doctor.save();
  res.json({ success: true, doctor });
};

module.exports = { getDoctors, updateDoctor };
