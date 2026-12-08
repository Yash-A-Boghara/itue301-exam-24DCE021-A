const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const { calculateFee, isObjectId } = require('../utils/helpers');

// Shape sent to the frontend
const format = (a) => ({
  _id: a._id,
  appointmentNo: a.appointmentNo,
  doctorId: a.doctor?._id || a.doctor,
  doctorName: a.doctor?.name,
  date: a.date,
  timeSlot: a.timeSlot,
  visitType: a.visitType,
  status: a.status,
  fee: a.fee,
});

const newAppointmentNo = () =>
  `APT-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

// :id can be the MongoDB _id or the appointmentNo
const findByParam = (id) =>
  Appointment.findOne(isObjectId(id) ? { _id: id } : { appointmentNo: id }).populate('doctor');

// POST /appointments (body already checked by validateAppointment)
const createAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new AppError('Doctor not found', 404);

  const taken = await Appointment.findOne({ doctor: doctorId, date, timeSlot, status: 'booked' });
  if (taken) throw new AppError('This time slot is already booked', 409);

  const appointment = await Appointment.create({
    appointmentNo: newAppointmentNo(),
    patient: req.user.id,
    doctor: doctorId,
    date,
    timeSlot,
    visitType,
    fee: calculateFee(doctor.consultationFee, visitType),
  });

  appointment.doctor = doctor;
  res.status(201).json({ success: true, appointment: format(appointment) });
};

// GET /appointments/my
const getMyAppointments = async (req, res) => {
  const list = await Appointment.find({ patient: req.user.id })
    .populate('doctor')
    .sort({ date: 1, timeSlot: 1 });
  res.json(list.map(format));
};

// PATCH /appointments/:id/cancel - owner (or admin) cancels a booked appointment
const cancelAppointment = async (req, res) => {
  const appointment = await findByParam(req.params.id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  if (req.user.role !== 'admin' && String(appointment.patient) !== req.user.id) {
    throw new AppError('You can only cancel your own appointments', 403);
  }
  if (appointment.status !== 'booked') {
    throw new AppError(`Cannot cancel a ${appointment.status} appointment`, 400);
  }

  appointment.status = 'cancelled';
  await appointment.save();
  res.json({ success: true, appointment: format(appointment) });
};

// PATCH /appointments/:id/status - doctor (own patients) or admin
const updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!['completed', 'cancelled'].includes(status)) {
    throw new AppError('Status must be completed or cancelled', 400);
  }

  const appointment = await findByParam(req.params.id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  if (req.user.role === 'doctor' && String(appointment.doctor.user) !== req.user.id) {
    throw new AppError('This appointment does not belong to you', 403);
  }
  if (appointment.status !== 'booked') {
    throw new AppError(`Appointment is already ${appointment.status}`, 400);
  }

  appointment.status = status;
  await appointment.save();
  res.json({ success: true, appointment: format(appointment) });
};

module.exports = { createAppointment, getMyAppointments, cancelAppointment, updateStatus };
