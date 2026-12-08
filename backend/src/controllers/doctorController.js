const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const { isObjectId } = require('../utils/helpers');
const { cache, DOCTORS_KEY, TTL_SECONDS } = require('../utils/cache');

// GET /doctors - cached for 60 seconds
// X-Cache: HIT  -> answer came from node-cache (no database call)
// X-Cache: MISS -> answer came from MongoDB and was stored in the cache
const getDoctors = async (req, res) => {
  const cached = cache.get(DOCTORS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json(cached);
  }

  const doctors = await Doctor.find().select('-user').sort('name').lean();
  cache.set(DOCTORS_KEY, doctors, TTL_SECONDS);
  res.set('X-Cache', 'MISS');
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

  const { specialization, consultationFee, isAvailable } = req.body;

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

  if (isAvailable !== undefined) {
    if (typeof isAvailable !== 'boolean') {
      throw new AppError('isAvailable must be true or false', 400);
    }
    doctor.isAvailable = isAvailable;
  }

  await doctor.save();
  // The saved data changed, so the cached list is outdated - remove it.
  // The next GET /doctors reads fresh data from MongoDB (X-Cache: MISS).
  cache.del(DOCTORS_KEY);
  // Do not send the internal login-account id to the client
  const { user, ...publicDoctor } = doctor.toObject();
  res.json({ success: true, doctor: publicDoctor });
};

module.exports = { getDoctors, updateDoctor };
