const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const { createTransaction, getTransactions, getTodayTransactions, getTransactionDetail, requestRefund, processRefund } = require('../controllers/pos.controller');

router.post('/', auth, createTransaction);
router.get('/', auth, adminOnly, getTransactions);
router.get('/today', auth, getTodayTransactions);
router.get('/:id', auth, getTransactionDetail);
router.put('/:id/refund', auth, requestRefund);
router.put('/:id/refund/process', auth, adminOnly, processRefund);

module.exports = router;
