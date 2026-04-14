const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const logAction = require('../utils/auditLog');

// Login
const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required.' });
        }

        const result = await pool.query('SELECT * FROM users WHERE username = $1 AND is_active = true', [username]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const user = result.rows[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role, full_name: user.full_name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        await logAction(user.id, 'LOGIN', 'user', user.id, `${user.full_name} logged in`);

        res.json({
            token,
            user: { id: user.id, username: user.username, role: user.role, full_name: user.full_name }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get current user profile
const getProfile = async (req, res) => {
    try {
        const result = await pool.query('SELECT id, username, full_name, role, is_active, created_at FROM users WHERE id = $1', [req.user.id]);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get all users (admin)
const getUsers = async (req, res) => {
    try {
        const result = await pool.query('SELECT id, username, full_name, role, is_active, created_at FROM users ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Create user (admin)
const createUser = async (req, res) => {
    try {
        const { username, password, full_name, role } = req.body;
        if (!username || !password || !full_name || !role) {
            return res.status(400).json({ error: 'All fields are required.' });
        }
        if (!['admin', 'kasir'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role.' });
        }

        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, password, full_name, role) VALUES ($1, $2, $3, $4) RETURNING id, username, full_name, role',
            [username, hashed, full_name, role]
        );

        await logAction(req.user.id, 'CREATE_USER', 'user', result.rows[0].id, `Created user ${username} (${role})`);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Username already exists.' });
        }
        res.status(500).json({ error: 'Server error.' });
    }
};

// Update user (admin)
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { full_name, role, is_active, password } = req.body;

        let query = 'UPDATE users SET full_name = COALESCE($1, full_name), role = COALESCE($2, role), is_active = COALESCE($3, is_active), updated_at = NOW()';
        let params = [full_name, role, is_active];
        let paramIdx = 4;

        if (password) {
            const hashed = await bcrypt.hash(password, 10);
            query += `, password = $${paramIdx}`;
            params.push(hashed);
            paramIdx++;
        }

        query += ` WHERE id = $${paramIdx} RETURNING id, username, full_name, role, is_active`;
        params.push(id);

        const result = await pool.query(query, params);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        await logAction(req.user.id, 'UPDATE_USER', 'user', id, `Updated user ${result.rows[0].username}`);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Delete user (admin)
const deleteUser = async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;

        // Prevent deleting self
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account.' });
        }

        await client.query('BEGIN');

        // Delete associated audit logs first due to foreign key constraint
        await client.query('DELETE FROM audit_logs WHERE user_id = $1', [id]);

        const result = await client.query('DELETE FROM users WHERE id = $1 RETURNING username', [id]);
        if (result.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'User not found.' });
        }

        await logAction(req.user.id, 'DELETE_USER', 'user', id, `Deleted user ${result.rows[0].username}`);

        await client.query('COMMIT');
        res.json({ message: 'User deleted successfully.' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Delete user error:', err);
        res.status(500).json({ error: 'Server error.' });
    } finally {
        client.release();
    }
};

module.exports = { login, getProfile, getUsers, createUser, updateUser, deleteUser };
