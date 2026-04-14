const pool = require('../config/db');
const logAction = require('../utils/auditLog');

// Open shift
const openShift = async (req, res) => {
    try {
        const existing = await pool.query(
            'SELECT * FROM shifts WHERE cashier_id = $1 AND closed_at IS NULL',
            [req.user.id]
        );
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'You already have an open shift.', shift: existing.rows[0] });
        }

        const { opening_cash } = req.body;
        if (opening_cash === undefined || opening_cash === null) {
            return res.status(400).json({ error: 'Opening cash amount is required.' });
        }

        const result = await pool.query(
            'INSERT INTO shifts (cashier_id, opening_cash) VALUES ($1, $2) RETURNING *',
            [req.user.id, opening_cash]
        );

        await logAction(req.user.id, 'OPEN_SHIFT', 'shift', result.rows[0].id, `Shift opened with Rp ${opening_cash}`);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Open shift error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Close shift
const closeShift = async (req, res) => {
    try {
        const { closing_cash, notes } = req.body;
        if (closing_cash === undefined || closing_cash === null) {
            return res.status(400).json({ error: 'Closing cash amount is required.' });
        }

        const existing = await pool.query(
            'SELECT * FROM shifts WHERE cashier_id = $1 AND closed_at IS NULL',
            [req.user.id]
        );
        if (existing.rows.length === 0) {
            return res.status(400).json({ error: 'No open shift found.' });
        }

        const shift = existing.rows[0];
        const expectedCash = parseFloat(shift.opening_cash) + parseFloat(shift.total_cash_sales);
        const difference = parseFloat(closing_cash) - expectedCash;

        const result = await pool.query(
            `UPDATE shifts SET closing_cash = $1, difference = $2, notes = $3, closed_at = NOW() WHERE id = $4 RETURNING *`,
            [closing_cash, difference, notes, shift.id]
        );

        await logAction(req.user.id, 'CLOSE_SHIFT', 'shift', shift.id,
            `Shift closed. Expected: Rp ${expectedCash}, Actual: Rp ${closing_cash}, Diff: Rp ${difference}`);
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Close shift error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get current active shift
const getActiveShift = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM shifts WHERE cashier_id = $1 AND closed_at IS NULL',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.json(null);
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get all shifts (admin report)
const getShifts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const dateFrom = req.query.date_from;
        const dateTo = req.query.date_to;
        const isExport = req.query.export === 'true';

        let where = '';
        const params = [];
        let paramIdx = 1;

        if (dateFrom) {
            where += ` AND s.opened_at >= $${paramIdx}`;
            params.push(dateFrom);
            paramIdx++;
        }
        if (dateTo) {
            where += ` AND s.opened_at <= $${paramIdx}`;
            params.push(dateTo + ' 23:59:59');
            paramIdx++;
        }

        const countResult = await pool.query(`SELECT COUNT(*) FROM shifts s WHERE 1=1 ${where}`, params);
        const total = parseInt(countResult.rows[0].count);

        let query = `
      SELECT s.*, u.full_name as cashier_name
      FROM shifts s
      JOIN users u ON s.cashier_id = u.id
      WHERE 1=1 ${where}
      ORDER BY s.opened_at DESC
    `;

        if (!isExport) {
            params.push(limit);
            params.push(offset);
            query += ` LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
        }

        const result = await pool.query(query, params);

        res.json({
            shifts: result.rows,
            total,
            page: isExport ? 1 : page,
            totalPages: isExport ? 1 : Math.ceil(total / limit)
        });
    } catch (err) {
        console.error('Get shifts error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Update shift (admin edit)
const updateShift = async (req, res) => {
    try {
        const { id } = req.params;
        const { opening_cash, closing_cash, notes } = req.body;

        const existing = await pool.query('SELECT * FROM shifts WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Shift not found.' });
        }

        const shift = existing.rows[0];
        const newOpening = opening_cash !== undefined ? parseFloat(opening_cash) : parseFloat(shift.opening_cash);
        const newClosing = closing_cash !== undefined ? parseFloat(closing_cash) : (shift.closing_cash ? parseFloat(shift.closing_cash) : null);

        let difference = shift.difference;
        if (newClosing !== null) {
            const expectedCash = newOpening + parseFloat(shift.total_cash_sales);
            difference = newClosing - expectedCash;
        }

        const result = await pool.query(
            `UPDATE shifts SET 
        opening_cash = $1, 
        closing_cash = $2, 
        difference = $3, 
        notes = $4
       WHERE id = $5 RETURNING *`,
            [newOpening, newClosing, difference, notes !== undefined ? notes : shift.notes, id]
        );

        // Get with cashier name
        const full = await pool.query(`
      SELECT s.*, u.full_name as cashier_name
      FROM shifts s JOIN users u ON s.cashier_id = u.id
      WHERE s.id = $1
    `, [id]);

        await logAction(req.user.id, 'UPDATE_SHIFT', 'shift', id,
            `Admin edited shift #${id} (opening: ${newOpening}, closing: ${newClosing})`);

        res.json(full.rows[0]);
    } catch (err) {
        console.error('Update shift error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Delete shift (admin only)
const deleteShift = async (req, res) => {
    try {
        const { id } = req.params;

        const existing = await pool.query('SELECT * FROM shifts WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Shift not found.' });
        }

        if (existing.rows[0].closed_at === null) {
            return res.status(400).json({ error: 'Cannot delete an active shift. Please close it first.' });
        }

        await pool.query('DELETE FROM shifts WHERE id = $1', [id]);
        await logAction(req.user.id, 'DELETE_SHIFT', 'shift', id, `Admin deleted shift #${id}`);

        res.json({ message: 'Shift deleted successfully.' });
    } catch (err) {
        console.error('Delete shift error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

module.exports = { openShift, closeShift, getActiveShift, getShifts, updateShift, deleteShift };
