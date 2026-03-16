const express = require('express');
const {
  getAppointments,
  getAppointment,
  createAppointment,
  updateAppointment,
  rescheduleAppointment,
  cancelAppointment,
  completeAppointment,
  submitStudentFeedback,
  getUpcomingAppointments,
  getAvailableTimeSlots
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

// General appointment routes
router.route('/')
  .get(getAppointments)
  .post(createAppointment);

router.get('/upcoming', getUpcomingAppointments);
router.get('/available-slots', getAvailableTimeSlots);

router.route('/:id')
  .get(getAppointment)
  .put(authorize('counselor', 'admin'), updateAppointment);

// Appointment actions
router.put('/:id/reschedule', rescheduleAppointment);
router.put('/:id/cancel', cancelAppointment);
router.put('/:id/complete', authorize('counselor', 'admin'), completeAppointment);
router.put('/:id/feedback', submitStudentFeedback);

module.exports = router;
