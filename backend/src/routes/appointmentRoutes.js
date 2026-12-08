const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateStatus,
} = require('../controllers/appointmentController');

const router = express.Router();

router.use(authGuard);

router.post('/', authorize('patient'), validateAppointment, createAppointment);
router.get('/my', getMyAppointments);
router.get('/doctor', authorize('doctor'), getDoctorAppointments);
router.patch('/:id/cancel', cancelAppointment);
router.patch('/:id/status', authorize('doctor'), updateStatus);

module.exports = router;
