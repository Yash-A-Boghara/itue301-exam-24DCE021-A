const { appointmentEvents, APPOINTMENT_BOOKED } = require('./appointmentEvents');

const SMS_DELAY_MS = 2000;

const time = () => new Date().toISOString().slice(11, 23);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulated SMS - no real SMS service is used. It only waits 2 seconds.
const sendSmsReminder = async (appointment) => {
  console.log(`[SMS ${time()}] Sending reminder for ${appointment.appointmentNo}...`);
  await wait(SMS_DELAY_MS);
  console.log(
    `[SMS ${time()}] Reminder sent for ${appointment.appointmentNo} ` +
      `(${appointment.date} ${appointment.timeSlot}) - simulation complete`
  );
};

// Called once at startup. EventEmitter does not wait for async listeners,
// so the booking request is never delayed by this work.
const registerSmsReminderListener = () => {
  appointmentEvents.on(APPOINTMENT_BOOKED, async (appointment) => {
    try {
      await sendSmsReminder(appointment);
    } catch (err) {
      // A failed reminder must never crash the server
      console.error(`[SMS] Reminder failed: ${err.message}`);
    }
  });
};

module.exports = { registerSmsReminderListener };
