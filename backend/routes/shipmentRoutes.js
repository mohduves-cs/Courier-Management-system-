const express = require('express');
const {
  createBooking,
  getCustomerDashboard,
  getMyShipments,
  getShipmentById,
  cancelBooking,
  updateShipmentStatus,
} = require('../controllers/shipmentController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('customer', 'admin'), createBooking);
router.get('/customer-dashboard', authorize('customer'), getCustomerDashboard);
router.get('/my', authorize('customer'), getMyShipments);
router.get('/:id', getShipmentById);
router.patch('/:id/cancel', authorize('customer', 'admin'), cancelBooking);
router.patch('/:id/status', authorize('admin', 'agent'), updateShipmentStatus);

module.exports = router;
