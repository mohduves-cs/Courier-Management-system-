const express = require('express');
const {
  getAgentDashboard,
  getAssignedDeliveries,
  getDeliveryHistory,
  updateAvailability,
} = require('../controllers/agentController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('agent'));

router.get('/dashboard', getAgentDashboard);
router.get('/deliveries', getAssignedDeliveries);
router.get('/history', getDeliveryHistory);
router.patch('/availability', updateAvailability);

module.exports = router;
