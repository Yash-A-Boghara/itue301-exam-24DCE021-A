const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];
const VISIT_TYPES = ['in-person', 'video'];
const ROLES = ['patient', 'doctor', 'admin'];
const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
// Doctors may only move an appointment one step forward
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

module.exports = { TIME_SLOTS, VISIT_TYPES, ROLES, STATUSES, NEXT_STATUS };
