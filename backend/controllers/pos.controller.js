const pool = require('../config/db');
const logAction = require('../utils/auditLog');

// Create transaction (POS)
const createTransaction = async (req, res) => {
    const client = await pool.connect();
    try {
        const { items, payment_method, shift_id, customer_name, tax_percentage, discount_amount, paid_amount } = req.body;
        if (!items || items.length === 0) return res.status(400).json({ error: 'Cart is empty.' });
        if (!payment_method) return res.status(400).json({ error: 'Payment method is required.' });
        if (!shift_id) return res.status(400).json({ error: 'No active shift. Please open a shift first.' });

        await client.query('BEGIN');

        // Generate invoice number: INV-YYYYMMDD-XXXX
        const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const countResult = await client.query(
            "SELECT COUNT(*) FROM transactions WHERE created_at::date = CURRENT_DATE"
        );
        const count = parseInt(countResult.rows[0].count) + 1;
        const invoice_number = `INV-${today}-${String(count).padStart(4, '0')}`;

        // Calculate subtotal
        let subtotal = 0;
        const itemDetails = [];

        for (const item of items) {
            const menuResult = await client.query('SELECT id, name, selling_price FROM menus WHERE id = $1', [item.menu_id]);
            if (menuResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: `Menu item not found: ${item.menu_id}` });
            }
            const menu = menuResult.rows[0];
            const itemSubtotal = parseFloat(menu.selling_price) * item.qty;
            subtotal += itemSubtotal;
            itemDetails.push({ menu_id: menu.id, menu_name: menu.name, qty: item.qty, price: parseFloat(menu.selling_price), subtotal: itemSubtotal });
        }

        // Calculations
        const taxVal = parseFloat(tax_percentage) || 0;
        const discVal = parseFloat(discount_amount) || 0;
        const taxAmount = (subtotal - discVal) * (taxVal / 100);
        const totalAmount = subtotal - discVal + taxAmount;

        let changeAmount = 0;
        if (payment_method === 'cash') {
            const paid = parseFloat(paid_amount) || 0;
            if (paid < totalAmount) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Uang tunai tidak mencukupi.' });
            }
            changeAmount = paid - totalAmount;
        }

        // Insert transaction
        const txnResult = await client.query(
            `INSERT INTO transactions 
            (invoice_number, cashier_id, shift_id, total_amount, subtotal, tax_percentage, tax_amount, discount_amount, payment_method, customer_name, paid_amount, change_amount) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
            [invoice_number, req.user.id, shift_id, totalAmount, subtotal, taxVal, taxAmount, discVal, payment_method, customer_name, paid_amount || 0, changeAmount]
        );
        const transaction = txnResult.rows[0];

        // Insert transaction items
        for (const item of itemDetails) {
            await client.query(
                'INSERT INTO transaction_items (transaction_id, menu_id, menu_name, qty, price, subtotal) VALUES ($1, $2, $3, $4, $5, $6)',
                [transaction.id, item.menu_id, item.menu_name, item.qty, item.price, item.subtotal]
            );
        }

        // Reduce ingredient stock based on recipes
        for (const item of items) {
            const recipes = await client.query(
                'SELECT ingredient_id, quantity_used FROM menu_recipes WHERE menu_id = $1',
                [item.menu_id]
            );
            for (const recipe of recipes.rows) {
                const totalUsed = parseFloat(recipe.quantity_used) * item.qty;
                await client.query(
                    'UPDATE ingredients SET current_stock = current_stock - $1, updated_at = NOW() WHERE id = $2',
                    [totalUsed, recipe.ingredient_id]
                );
            }
        }

        // Update shift sales
        if (payment_method === 'cash') {
            await client.query(
                'UPDATE shifts SET total_cash_sales = total_cash_sales + $1 WHERE id = $2',
                [totalAmount, shift_id]
            );
        } else {
            await client.query(
                'UPDATE shifts SET total_non_cash_sales = total_non_cash_sales + $1 WHERE id = $2',
                [totalAmount, shift_id]
            );
        }

        await client.query('COMMIT');

        // Get full transaction with items
        const fullTxn = await pool.query(`
      SELECT t.*, u.full_name as cashier_name
      FROM transactions t
      JOIN users u ON t.cashier_id = u.id
      WHERE t.id = $1
    `, [transaction.id]);

        const txnItems = await pool.query('SELECT * FROM transaction_items WHERE transaction_id = $1', [transaction.id]);

        // Check for low stock warnings
        const lowStock = await pool.query('SELECT name, current_stock, minimum_stock, unit FROM ingredients WHERE current_stock < minimum_stock');

        res.status(201).json({
            transaction: fullTxn.rows[0],
            items: txnItems.rows,
            low_stock_warnings: lowStock.rows
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Transaction error:', err);
        res.status(500).json({ error: 'Server error.' });
    } finally {
        client.release();
    }
};

// Get transactions with pagination
const getTransactions = async (req, res) => {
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
            where += ` AND t.created_at >= $${paramIdx}`;
            params.push(dateFrom);
            paramIdx++;
        }
        if (dateTo) {
            where += ` AND t.created_at <= $${paramIdx}`;
            params.push(dateTo + ' 23:59:59');
            paramIdx++;
        }

        const countResult = await pool.query(
            `SELECT COUNT(*) FROM transactions t WHERE 1=1 ${where}`, params
        );
        const total = parseInt(countResult.rows[0].count);

        let query = `
      SELECT t.*, u.full_name as cashier_name
      FROM transactions t
      JOIN users u ON t.cashier_id = u.id
      WHERE 1=1 ${where}
      ORDER BY t.created_at DESC
    `;

        if (!isExport) {
            params.push(limit);
            params.push(offset);
            query += ` LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
        }

        const result = await pool.query(query, params);

        res.json({
            transactions: result.rows,
            total,
            page: isExport ? 1 : page,
            totalPages: isExport ? 1 : Math.ceil(total / limit)
        });
    } catch (err) {
        console.error('Get transactions error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get today's transactions (for kasir)
const getTodayTransactions = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT t.*, u.full_name as cashier_name
      FROM transactions t
      JOIN users u ON t.cashier_id = u.id
      WHERE t.created_at::date = CURRENT_DATE AND t.cashier_id = $1
      ORDER BY t.created_at DESC
    `, [req.user.id]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get transaction detail
const getTransactionDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const txn = await pool.query(`
      SELECT t.*, u.full_name as cashier_name
      FROM transactions t
      JOIN users u ON t.cashier_id = u.id
      WHERE t.id = $1
    `, [id]);
        if (txn.rows.length === 0) return res.status(404).json({ error: 'Transaction not found.' });

        const items = await pool.query('SELECT * FROM transaction_items WHERE transaction_id = $1', [id]);
        res.json({ transaction: txn.rows[0], items: items.rows });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Request refund (kasir)
const requestRefund = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ error: 'Refund reason is required.' });

        const result = await pool.query(
            "UPDATE transactions SET status = 'pending_refund', refund_reason = $1 WHERE id = $2 AND status = 'completed' RETURNING *",
            [reason, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction not found or already refunded.' });

        await logAction(req.user.id, 'REQUEST_REFUND', 'transaction', id, `Refund requested: ${reason}`);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Approve/Reject refund (admin)
const processRefund = async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { action } = req.body; // 'approve' or 'reject'

        if (!['approve', 'reject'].includes(action)) {
            return res.status(400).json({ error: 'Action must be approve or reject.' });
        }

        await client.query('BEGIN');

        const txn = await client.query("SELECT * FROM transactions WHERE id = $1 AND status = 'pending_refund'", [id]);
        if (txn.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'No pending refund found.' });
        }

        if (action === 'approve') {
            await client.query(
                "UPDATE transactions SET status = 'refunded', refund_approved_by = $1, refund_at = NOW() WHERE id = $2",
                [req.user.id, id]
            );

            // Restore ingredient stock
            const items = await client.query('SELECT * FROM transaction_items WHERE transaction_id = $1', [id]);
            for (const item of items.rows) {
                const recipes = await client.query('SELECT ingredient_id, quantity_used FROM menu_recipes WHERE menu_id = $1', [item.menu_id]);
                for (const recipe of recipes.rows) {
                    const totalUsed = parseFloat(recipe.quantity_used) * item.qty;
                    await client.query(
                        'UPDATE ingredients SET current_stock = current_stock + $1, updated_at = NOW() WHERE id = $2',
                        [totalUsed, recipe.ingredient_id]
                    );
                }
            }

            // Update shift sales
            const transaction = txn.rows[0];
            if (transaction.payment_method === 'cash') {
                await client.query(
                    'UPDATE shifts SET total_cash_sales = total_cash_sales - $1 WHERE id = $2',
                    [transaction.total_amount, transaction.shift_id]
                );
            } else {
                await client.query(
                    'UPDATE shifts SET total_non_cash_sales = total_non_cash_sales - $1 WHERE id = $2',
                    [transaction.total_amount, transaction.shift_id]
                );
            }

            await logAction(req.user.id, 'APPROVE_REFUND', 'transaction', id, `Refund approved for INV ${transaction.invoice_number}`);
        } else {
            await client.query(
                "UPDATE transactions SET status = 'completed', refund_reason = NULL WHERE id = $1",
                [id]
            );
            await logAction(req.user.id, 'REJECT_REFUND', 'transaction', id, 'Refund rejected');
        }

        await client.query('COMMIT');
        const updated = await pool.query('SELECT * FROM transactions WHERE id = $1', [id]);
        res.json(updated.rows[0]);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Process refund error:', err);
        res.status(500).json({ error: 'Server error.' });
    } finally {
        client.release();
    }
};

module.exports = { createTransaction, getTransactions, getTodayTransactions, getTransactionDetail, requestRefund, processRefund };
