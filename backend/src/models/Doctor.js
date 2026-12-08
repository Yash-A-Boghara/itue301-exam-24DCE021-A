const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    // Login account of the doctor (used to check who may edit this profile)
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true },
    specialization: { type: String, required: true, trim: true },
    consultationFee: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
