const pool = require('../config/db');
const logAction = require('../utils/auditLog');

// Get all categories
const getCategories = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM categories ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        console.error('getCategories error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

// Create category
const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;
        if (!name) return res.status(400).json({ error: 'Name is required.' });

        const result = await pool.query(
            'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *',
            [name, description]
        );
        await logAction(req.user.id, 'CREATE_CATEGORY', 'category', result.rows[0].id, `Created category: ${name}`);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Update category
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, is_active } = req.body;
        const result = await pool.query(
            'UPDATE categories SET name = COALESCE($1, name), description = COALESCE($2, description), is_active = COALESCE($3, is_active) WHERE id = $4 RETURNING *',
            [name, description, is_active, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Category not found.' });
        await logAction(req.user.id, 'UPDATE_CATEGORY', 'category', id, `Updated category: ${result.rows[0].name}`);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Delete category
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Category not found.' });
        await logAction(req.user.id, 'DELETE_CATEGORY', 'category', id, `Deleted category: ${result.rows[0].name}`);
        res.json({ message: 'Category deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get all menus with category
const getMenus = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT m.*, c.name as category_name 
      FROM menus m 
      LEFT JOIN categories c ON m.category_id = c.id 
      ORDER BY c.name, m.name
    `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get available menus (for POS)
const getAvailableMenus = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT m.*, c.name as category_name 
      FROM menus m 
      LEFT JOIN categories c ON m.category_id = c.id 
      WHERE m.is_available = true AND (c.is_active = true OR c.is_active IS NULL)
      ORDER BY c.name, m.name
    `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Create menu
const createMenu = async (req, res) => {
    try {
        const { category_id, name, description, image_url, cost_price, selling_price } = req.body;
        if (!name || !selling_price) return res.status(400).json({ error: 'Name and selling price are required.' });

        const finalImageUrl = image_url || '/public/uploads/menus/default-menu.png';
        const result = await pool.query(
            'INSERT INTO menus (category_id, name, description, image_url, cost_price, selling_price) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [category_id, name, description, finalImageUrl, cost_price || 0, selling_price]
        );
        await logAction(req.user.id, 'CREATE_MENU', 'menu', result.rows[0].id, `Created menu: ${name}`);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Update menu
const updateMenu = async (req, res) => {
    try {
        const { id } = req.params;
        const { category_id, name, description, image_url, cost_price, selling_price, is_available } = req.body;

        const oldMenu = await pool.query('SELECT * FROM menus WHERE id = $1', [id]);
        if (oldMenu.rows.length === 0) return res.status(404).json({ error: 'Menu not found.' });

        const result = await pool.query(
            `UPDATE menus SET 
        category_id = COALESCE($1, category_id), name = COALESCE($2, name), 
        description = COALESCE($3, description), image_url = COALESCE($4, image_url),
        cost_price = COALESCE($5, cost_price), selling_price = COALESCE($6, selling_price), 
        is_available = COALESCE($7, is_available), updated_at = NOW()
       WHERE id = $8 RETURNING *`,
            [category_id, name, description, image_url, cost_price, selling_price, is_available, id]
        );

        // Log price changes
        if (selling_price && selling_price !== oldMenu.rows[0].selling_price) {
            await logAction(req.user.id, 'UPDATE_PRICE', 'menu', id,
                `Price changed: ${oldMenu.rows[0].name} from ${oldMenu.rows[0].selling_price} to ${selling_price}`);
        } else {
            await logAction(req.user.id, 'UPDATE_MENU', 'menu', id, `Updated menu: ${result.rows[0].name}`);
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Delete menu
const deleteMenu = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM menus WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Menu not found.' });
        await logAction(req.user.id, 'DELETE_MENU', 'menu', id, `Deleted menu: ${result.rows[0].name}`);
        res.json({ message: 'Menu deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get public menus (no auth)
const getPublicMenus = async (req, res) => {
    try {
        const categories = await pool.query('SELECT * FROM categories WHERE is_active = true ORDER BY name');
        const menus = await pool.query(`
            SELECT m.*, c.name as category_name 
            FROM menus m 
            LEFT JOIN categories c ON m.category_id = c.id 
            WHERE m.is_available = true AND (c.is_active = true OR c.is_active IS NULL)
            ORDER BY c.name, m.name
        `);
        res.json({
            categories: categories.rows,
            menus: menus.rows
        });
    } catch (err) {
        console.error('getPublicMenus error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
};

module.exports = {
    getCategories, createCategory, updateCategory, deleteCategory,
    getMenus, getAvailableMenus, createMenu, updateMenu, deleteMenu,
    getPublicMenus
};
