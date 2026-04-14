const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

process.on('uncaughtException', (err) => {
    console.error('💥 CRITICAL: Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('💥 CRITICAL: Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/public', express.static('public'));

// Rate limiting for login
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: { error: 'Too many login attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Routes
const authRoutes = require('./routes/auth.routes');
const menuRoutes = require('./routes/menu.routes');
const posRoutes = require('./routes/pos.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const shiftRoutes = require('./routes/shift.routes');
const adminRoutes = require('./routes/admin.routes');
const chatbotRoutes = require('./routes/chatbot.routes');

app.use('/api/auth', authRoutes);
app.use('/api/auth/login', loginLimiter);
app.use('/api/menu', menuRoutes);
app.use('/api/transactions', posRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`☕ Café Management API running on port ${PORT}`);
});
