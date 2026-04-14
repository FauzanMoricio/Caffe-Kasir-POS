const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const { login, getProfile, getUsers, createUser, updateUser, deleteUser } = require('../controllers/auth.controller');

router.post('/login', login);
router.get('/profile', auth, getProfile);
router.get('/users', auth, adminOnly, getUsers);
router.post('/users', auth, adminOnly, createUser);
router.put('/users/:id', auth, adminOnly, updateUser);
router.delete('/users/:id', auth, adminOnly, deleteUser);

module.exports = router;
