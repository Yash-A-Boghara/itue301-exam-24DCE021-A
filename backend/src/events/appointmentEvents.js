const EventEmitter = require('events');

// Shared emitter, e.g. emit('appointmentBooked', data)
module.exports = new EventEmitter();
