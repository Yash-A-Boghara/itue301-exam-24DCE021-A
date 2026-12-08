const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, STATUSES } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    timeSlot: { type: String, enum: TIME_SLOTS, required: true },
    visitType: { type: String, enum: VISIT_TYPES, required: true },
    fee: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'booked' },
  },
  { timestamps: true }
);

// Slot lookup. It is unique only while the appointment is not cancelled,
// so a cancelled slot can be booked again but two active bookings cannot exist.
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } } }
);
// "My appointments" list, newest first
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
