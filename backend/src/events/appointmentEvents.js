const EventEmitter = require('events');

// One shared emitter for the whole backend
const appointmentEvents = new EventEmitter();

// Name of the event emitted after a successful booking
const APPOINTMENT_BOOKED = 'appointment-booked';

module.exports = { appointmentEvents, APPOINTMENT_BOOKED };
