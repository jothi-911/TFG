const express = require('express');
const router = express.Router();
const { getReports, getReportById, createReport, generateReport, generateReportProxy, saveReportFromUnity } = require('../controllers/reportsController');
const { protect } = require('../middleware/auth');

router.post('/generate-report', protect, generateReportProxy);
router.post('/report', protect, saveReportFromUnity);
router.post('/vr-report', saveReportFromUnity); // Public endpoint for VR app to save report by email
router.post('/generate', protect, generateReport);
router.route('/').get(protect, getReports).post(protect, createReport);
router.route('/:id').get(protect, getReportById);

module.exports = router;
