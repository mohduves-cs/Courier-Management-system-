const express = require('express');
const {
  getDashboardStats,
  listAllCouriers,
  assignAgent,
  listCustomers,
  toggleUserActive,
  listBranchesAdmin,
  createBranch,
  updateBranch,
  listAgents,
  createAgent,
  updateAgent,
  listPaymentsAndRates,
  updatePaymentStatus,
  updateShippingRate,
  getReports,
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/couriers', listAllCouriers);
router.post('/couriers/:id/assign', assignAgent);

router.get('/customers', listCustomers);
router.patch('/users/:userId/toggle-active', toggleUserActive);

router.get('/branches', listBranchesAdmin);
router.post('/branches', createBranch);
router.put('/branches/:id', updateBranch);

router.get('/agents', listAgents);
router.post('/agents', createAgent);
router.put('/agents/:id', updateAgent);

router.get('/payments', listPaymentsAndRates);
router.patch('/payments/:id/status', updatePaymentStatus);
router.put('/rates/:id', updateShippingRate);

router.get('/reports', getReports);

module.exports = router;
