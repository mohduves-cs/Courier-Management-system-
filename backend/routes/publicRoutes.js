const express = require('express');
const { getBranches, calculateRate, trackCourier } = require('../controllers/publicController');

const router = express.Router();

router.get('/branches', getBranches);
router.post('/calculate-rate', calculateRate);
router.get('/track/:trackingNumber', trackCourier);

module.exports = router;
