const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const { getDashboardStats, getSalesChart, getPaymentBreakdown, getAuditLogs, resetDatabase, importTransactions, importShifts } = require('../controllers/admin.controller');

router.get('/dashboard', auth, adminOnly, getDashboardStats);
router.get('/sales-chart', auth, adminOnly, getSalesChart);
router.get('/payment-breakdown', auth, adminOnly, getPaymentBreakdown);
router.get('/audit-logs', auth, adminOnly, getAuditLogs);
router.delete('/reset-database', auth, adminOnly, resetDatabase);
router.post('/import-transactions', auth, adminOnly, importTransactions);
router.post('/import-shifts', auth, adminOnly, importShifts);

module.exports = router;
