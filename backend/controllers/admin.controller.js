const pool = require('../config/db');

// Helper to parse Indonesian date format: "D/M/YYYY, HH.mm.ss"
const parseIndonesianDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  try {
    // Check if it contains the expected format
    if (dateStr.includes(', ')) {
      const [datePart, timePart] = dateStr.split(', ');
      const [day, month, year] = datePart.split('/');
      const [hour, minute, second] = timePart.split('.');
      const d = new Date(year, month - 1, day, hour || 0, minute || 0, second || 0);
      if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch (e) {
    return new Date();
  }
};

// Dashboard stats
const getDashboardStats = async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    let dateWhere = '';
    let dateParams = [];
    if (date_from && date_to) {
      dateWhere = ` AND created_at BETWEEN $1 AND $2`;
      dateParams = [date_from, date_to + ' 23:59:59'];
    } else {
      dateWhere = ` AND created_at::date = CURRENT_DATE`;
    }

    // Revenue
    const revenue = await pool.query(`
      SELECT COALESCE(SUM(total_amount), 0) as total 
      FROM transactions 
      WHERE status = 'completed' ${dateWhere}
    `, dateParams);

    // Transactions Count
    const count = await pool.query(`
      SELECT COUNT(*) as total 
      FROM transactions 
      WHERE status = 'completed' ${dateWhere}
    `, dateParams);

    // Gross Profit
    const profit = await pool.query(`
      SELECT COALESCE(SUM(ti.qty * (m.selling_price - m.cost_price)), 0) as profit
      FROM transaction_items ti
      JOIN transactions t ON ti.transaction_id = t.id
      JOIN menus m ON ti.menu_id = m.id
      WHERE t.status = 'completed' ${dateWhere.replace('created_at', 't.created_at')}
    `, dateParams);

    // Revenue this month (always month-to-date for context)
    const monthRevenue = await pool.query(`
      SELECT COALESCE(SUM(total_amount), 0) as total 
      FROM transactions 
      WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE) AND status = 'completed'
    `);

    // Best selling items
    const bestSelling = await pool.query(`
      SELECT ti.menu_name, SUM(ti.qty) as total_qty, SUM(ti.subtotal) as total_revenue
      FROM transaction_items ti
      JOIN transactions t ON ti.transaction_id = t.id
      WHERE t.status = 'completed' ${dateWhere.replace('created_at', 't.created_at')}
      GROUP BY ti.menu_name
      ORDER BY total_qty DESC
      LIMIT 5
    `, dateParams);

    // Low stock count (remains overall)
    const lowStockCount = await pool.query('SELECT COUNT(*) as total FROM ingredients WHERE current_stock < minimum_stock');

    // Pending refunds
    const pendingRefunds = await pool.query("SELECT COUNT(*) as total FROM transactions WHERE status = 'pending_refund'");

    const revVal = parseFloat(revenue.rows[0].total);
    const prfVal = parseFloat(profit.rows[0].profit);

    res.json({
      revenue_today: revVal,
      revenue_month: parseFloat(monthRevenue.rows[0].total),
      transactions_today: parseInt(count.rows[0].total),
      profit_today: prfVal,
      margin_today: revVal > 0 ? ((prfVal / revVal) * 100).toFixed(1) : 0,
      best_selling: bestSelling.rows,
      low_stock_count: parseInt(lowStockCount.rows[0].total),
      pending_refunds: parseInt(pendingRefunds.rows[0].total)
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

const getSalesChart = async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    let query = '';
    let params = [];

    if (date_from && date_to) {
      query = `
                SELECT created_at::date as date, COUNT(*) as transactions, COALESCE(SUM(total_amount), 0) as revenue
                FROM transactions
                WHERE created_at BETWEEN $1 AND $2 AND status = 'completed'
                GROUP BY created_at::date ORDER BY date
            `;
      params = [date_from, date_to + ' 23:59:59'];
    } else {
      query = `
                SELECT created_at::date as date, COUNT(*) as transactions, COALESCE(SUM(total_amount), 0) as revenue
                FROM transactions
                WHERE created_at >= CURRENT_DATE - INTERVAL '6 days' AND status = 'completed'
                GROUP BY created_at::date ORDER BY date
            `;
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getPaymentBreakdown = async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    let dateWhere = '';
    let dateParams = [];
    if (date_from && date_to) {
      dateWhere = ` AND created_at BETWEEN $1 AND $2`;
      dateParams = [date_from, date_to + ' 23:59:59'];
    } else {
      dateWhere = ` AND created_at::date = CURRENT_DATE`;
    }

    const result = await pool.query(`
      SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
      FROM transactions
      WHERE status = 'completed' ${dateWhere}
      GROUP BY payment_method
    `, dateParams);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const resetDatabase = async (req, res) => {
  const client = await pool.connect();
  try {
    const { type } = req.query;
    await client.query('BEGIN');

    if (type === 'transactions') {
      await client.query('DELETE FROM transaction_items');
      await client.query('DELETE FROM transactions');
    } else if (type === 'shifts') {
      await client.query('DELETE FROM shifts');
    } else if (type === 'audit_logs') {
      await client.query('DELETE FROM audit_logs');
    } else {
      // Default: Reset everything
      await client.query('DELETE FROM transaction_items');
      await client.query('DELETE FROM transactions');
      await client.query('DELETE FROM audit_logs');
      await client.query('DELETE FROM shifts');
    }

    await client.query('COMMIT');
    res.json({ message: `Reset ${type || 'database'} successfully.` });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Reset error:', err);
    res.status(500).json({ error: 'Reset failed.' });
  } finally {
    client.release();
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM audit_logs');
    const result = await pool.query(`
      SELECT al.*, u.full_name as user_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    res.json({
      logs: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const importTransactions = async (req, res) => {
  const client = await pool.connect();
  try {
    const { data } = req.body; // Array of objects from Excel
    if (!data || !Array.isArray(data)) return res.status(400).json({ error: 'Format data tidak valid' });
    if (data.length > 0) {
      const firstRow = data[0];
      const hasTransactionHeader = firstRow['No. Invoice'] || firstRow['invoice_number'] || firstRow['invoice_no'];
      if (!hasTransactionHeader) return res.status(400).json({ error: 'File ini sepertinya bukan data Transaksi. Pastikan kolom "No. Invoice" tersedia.' });
    }

    await client.query('BEGIN');

    for (const row of data) {
      // Map Excel headers to DB columns
      const invoiceNumber = row['No. Invoice'] || row['invoice_number'] || row['invoice_no'] || `IMP-${Date.now()}`;
      const customer = row['Pelanggan'] || row['customer_name'] || 'Guest';
      const total = parseFloat(row['Total Akhir'] || row['total_amount'] || 0);
      const subtotal = parseFloat(row['Subtotal'] || row['subtotal'] || total);
      const taxPercentage = parseFloat(row['Pajak (%)'] || row['tax_percentage'] || 0);
      const taxAmount = parseFloat(row['Pajak (Rp)'] || row['tax_amount'] || 0);
      const discountAmount = parseFloat(row['Diskon'] || row['discount_amount'] || 0);
      const methodRaw = (row['Metode'] || row['payment_method'] || 'cash').toLowerCase();
      const validMethods = ['cash', 'qris', 'transfer'];
      let method = methodRaw === 'tunai' ? 'cash' : methodRaw;
      if (!validMethods.includes(method)) method = 'cash';

      const statusRaw = (row['Status'] || row['status'] || 'completed').toLowerCase();
      // Map Indonesian status labels back to English
      const statusMap = { 'selesai': 'completed', 'direfund': 'refunded', 'menunggu refund': 'pending_refund' };
      const status = statusMap[statusRaw] || statusRaw;
      const date = parseIndonesianDate(row['Waktu'] || row['created_at']);
      const paidAmount = parseFloat(row['Dibayar'] || row['paid_amount'] || total);
      const changeAmount = parseFloat(row['Kembalian'] || row['change_amount'] || 0);

      // Find cashier by name or use null
      const cashierName = row['Host / Kasir'] || row['Kasir'] || row['cashier_name'] || null;
      let cashierId = null;
      if (cashierName) {
        const cashierRes = await client.query('SELECT id FROM users WHERE full_name ILIKE $1 LIMIT 1', [cashierName]);
        if (cashierRes.rows.length > 0) cashierId = cashierRes.rows[0].id;
      }

      await client.query(
        `INSERT INTO transactions (invoice_number, cashier_id, total_amount, subtotal, tax_percentage, tax_amount, discount_amount, payment_method, status, customer_name, paid_amount, change_amount, created_at) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (invoice_number) DO NOTHING`,
        [invoiceNumber, cashierId, total, subtotal, taxPercentage, taxAmount, discountAmount, method, status, customer, paidAmount, changeAmount, date]
      );
    }

    await client.query('COMMIT');
    res.json({ message: `Successfully imported ${data.length} transactions.` });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Import Transactions Error:', err);
    res.status(500).json({ error: 'Import failed: ' + err.message });
  } finally {
    client.release();
  }
};

const importShifts = async (req, res) => {
  const client = await pool.connect();
  try {
    const { data } = req.body;
    if (!data || !Array.isArray(data)) return res.status(400).json({ error: 'Format data tidak valid' });
    if (data.length > 0) {
      const firstRow = data[0];
      const hasShiftHeader = firstRow['Waktu Mulai'] || firstRow['opened_at'] || firstRow['Modal Awal'];
      if (!hasShiftHeader) return res.status(400).json({ error: 'File ini sepertinya bukan data Laporan Shift. Pastikan kolom "Waktu Mulai" atau "Modal Awal" tersedia.' });
    }

    await client.query('BEGIN');

    for (const row of data) {
      const cashierName = row['Host / Kasir'] || row['cashier_name'];
      const openedAt = parseIndonesianDate(row['Waktu Mulai'] || row['opened_at']);
      const closedAtRaw = row['Waktu Selesai'] || row['closed_at'];
      const closedAt = (closedAtRaw === 'MASIH AKTIF' || !closedAtRaw) ? null : parseIndonesianDate(closedAtRaw);
      const opening = parseFloat(row['Modal Awal'] || row['opening_cash'] || 0);
      const cashSales = parseFloat(row['Total Tunai'] || row['total_cash_sales'] || 0);
      const nonCashSales = parseFloat(row['Total Non-Tunai'] || row['total_non_cash_sales'] || 0);
      const closingRaw = row['Laci Penutupan'] || row['closing_cash'];
      const closing = (closingRaw !== '-' && closingRaw !== undefined) ? parseFloat(closingRaw) : null;
      const diffRaw = row['Selisih'] || row['difference'];
      const diff = (diffRaw !== '-' && diffRaw !== undefined) ? parseFloat(diffRaw) : 0;
      const notes = row['Catatan'] || row['notes'] || '';

      // Resolve cashier name to ID
      let cashierId = null;
      if (cashierName) {
        const cashierRes = await client.query('SELECT id FROM users WHERE full_name ILIKE $1 LIMIT 1', [cashierName]);
        if (cashierRes.rows.length > 0) cashierId = cashierRes.rows[0].id;
      }

      await client.query(
        `INSERT INTO shifts 
                (cashier_id, opened_at, closed_at, opening_cash, total_cash_sales, total_non_cash_sales, closing_cash, difference, notes) 
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [cashierId, openedAt, closedAt, opening, cashSales, nonCashSales, closing, diff, notes]
      );
    }

    await client.query('COMMIT');
    res.json({ message: `Successfully imported ${data.length} shifts.` });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Import Shifts Error:', err);
    res.status(500).json({ error: 'Import failed: ' + err.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getDashboardStats, getSalesChart, getPaymentBreakdown,
  getAuditLogs, resetDatabase, importTransactions, importShifts
};
