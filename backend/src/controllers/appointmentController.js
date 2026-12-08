const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const { appointmentEvents, APPOINTMENT_BOOKED } = require('../events/appointmentEvents');
const { NEXT_STATUS } = require('../utils/constants');
const { calculateFee, isObjectId } = require('../utils/helpers');

const time = () => new Date().toISOString().slice(11, 23);

// Shape sent to the frontend (doctorId is populated when we have the doctor)
const format = (a) => ({
  _id: a._id,
  appointmentNo: a.appointmentNo,
  doctorId: a.doctorId?._id || a.doctorId,
  doctorName: a.doctorId?.name,
  patientName: a.patientId?.name,
  specialization: a.doctorId?.specialization,
  date: a.date,
  timeSlot: a.timeSlot,
  visitType: a.visitType,
  status: a.status,
  fee: a.fee,
});

// e.g. APT-LX3K9Q2A7F1C (time based part + random part, so it is unique)
const newAppointmentNo = () =>
  `APT-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

// :id can be the MongoDB _id or the appointmentNo
const findByParam = (id) =>
  Appointment.findOne(isObjectId(id) ? { _id: id } : { appointmentNo: id }).populate('doctorId');

// POST /appointments (body already checked by validateAppointment)
// The fee is never read from the request body - it is calculated here.
const createAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  console.log(`[BOOKING ${time()}] 1. Request received`);

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    throw new AppError('Doctor does not exist or is not available', 400);
  }

  // Cancelled appointments do not block the slot
  const taken = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (taken) throw new AppError('This time slot is already booked', 409);

  // If two requests arrive together, the unique index rejects the second
  // one and the error handler turns it into 409.
  const appointment = await Appointment.create({
    appointmentNo: newAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee: calculateFee(doctor.consultationFee, visitType),
  });

  console.log(`[BOOKING ${time()}] 2. Appointment saved (${appointment.appointmentNo})`);

  appointment.doctorId = doctor;
  res.status(201).json({ success: true, appointment: format(appointment) });
  console.log(`[BOOKING ${time()}] 3. API response sent`);

  // Fire the event AFTER the response. The listener runs in the background.
  try {
    appointmentEvents.emit(APPOINTMENT_BOOKED, {
      appointmentNo: appointment.appointmentNo,
      patientId: String(appointment.patientId),
      doctorName: doctor.name,
      date,
      timeSlot,
    });
  } catch (err) {
    console.error(`[BOOKING] Event listener error: ${err.message}`);
  }
};

// GET /appointments/my - only the logged-in patient's appointments, newest date first
const getMyAppointments = async (req, res) => {
  const list = await Appointment.find({ patientId: req.user.id })
    .populate('doctorId', 'name specialization')
    .sort({ date: -1, timeSlot: -1 });
  res.json(list.map(format));
};

// GET /appointments/doctor - appointments of the logged-in doctor (used by Doctor Panel)
const getDoctorAppointments = async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user.id });
  if (!doctor) throw new AppError('No doctor profile linked to this account', 404);

  const list = await Appointment.find({ doctorId: doctor._id })
    .populate('doctorId', 'name specialization')
    .populate('patientId', 'name')
    .sort({ date: -1, timeSlot: -1 });
  res.json(list.map(format));
};

// PATCH /appointments/:id/cancel - only the owner, only while status is booked
const cancelAppointment = async (req, res) => {
  const appointment = await findByParam(req.params.id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  if (String(appointment.patientId) !== req.user.id) {
    throw new AppError('You can only cancel your own appointments', 403);
  }
  if (appointment.status !== 'booked') {
    throw new AppError(`Only booked appointments can be cancelled (this one is ${appointment.status})`, 400);
  }

  appointment.status = 'cancelled';
  await appointment.save();
  res.json({ success: true, appointment: format(appointment) });
};

// PATCH /appointments/:id/status - the doctor moves it one step forward:
// booked -> checked-in -> in-consultation -> completed
const updateStatus = async (req, res) => {
  const { status } = req.body;

  const appointment = await findByParam(req.params.id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  if (String(appointment.doctorId.user) !== req.user.id) {
    throw new AppError('This appointment does not belong to you', 403);
  }

  const allowedNext = NEXT_STATUS[appointment.status];
  if (!allowedNext) {
    throw new AppError(`A ${appointment.status} appointment cannot be changed`, 400);
  }
  if (status !== allowedNext) {
    throw new AppError(`Invalid transition: ${appointment.status} -> ${status}. Next allowed status is ${allowedNext}`, 400);
  }

  appointment.status = status;
  await appointment.save();
  res.json({ success: true, appointment: format(appointment) });
};

module.exports = { createAppointment, getMyAppointments, getDoctorAppointments, cancelAppointment, updateStatus };
