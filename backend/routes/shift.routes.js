const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const { openShift, closeShift, getActiveShift, getShifts, updateShift, deleteShift } = require('../controllers/shift.controller');

router.post('/open', auth, openShift);
router.post('/close', auth, closeShift);
router.get('/active', auth, getActiveShift);
router.get('/', auth, adminOnly, getShifts);
router.put('/:id', auth, adminOnly, updateShift);
router.delete('/:id', auth, adminOnly, deleteShift);

module.exports = router;
