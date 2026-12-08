const AppError = require('../utils/AppError');
const { TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');
const { isObjectId, isValidDateString, todayString } = require('../utils/helpers');

// Checks the booking body before any database call is made
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!isObjectId(doctorId)) throw new AppError('Invalid doctor id', 400);
  if (!isValidDateString(date)) throw new AppError('Invalid date, use YYYY-MM-DD', 400);
  if (date < todayString()) throw new AppError('Date cannot be in the past', 400);
  if (!TIME_SLOTS.includes(timeSlot)) {
    throw new AppError(`Invalid time slot, allowed: ${TIME_SLOTS.join(', ')}`, 400);
  }
  if (!VISIT_TYPES.includes(visitType)) {
    throw new AppError(`Invalid visit type, allowed: ${VISIT_TYPES.join(', ')}`, 400);
  }
  next();
};

module.exports = validateAppointment;
