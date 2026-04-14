const pool = require('../config/db');
const logAction = require('../utils/auditLog');

// Get all ingredients
const getIngredients = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM ingredients ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get low stock warnings
const getLowStock = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM ingredients WHERE current_stock < minimum_stock ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Create ingredient
const createIngredient = async (req, res) => {
    try {
        const { name, unit, current_stock, minimum_stock } = req.body;
        if (!name || !unit) return res.status(400).json({ error: 'Name and unit are required.' });

        const result = await pool.query(
            'INSERT INTO ingredients (name, unit, current_stock, minimum_stock) VALUES ($1, $2, $3, $4) RETURNING *',
            [name, unit, current_stock || 0, minimum_stock || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Update ingredient stock
const updateIngredient = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, unit, current_stock, minimum_stock } = req.body;

        const result = await pool.query(
            `UPDATE ingredients SET 
        name = COALESCE($1, name), unit = COALESCE($2, unit), 
        current_stock = COALESCE($3, current_stock), minimum_stock = COALESCE($4, minimum_stock),
        updated_at = NOW()
       WHERE id = $5 RETURNING *`,
            [name, unit, current_stock, minimum_stock, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Ingredient not found.' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Delete ingredient
const deleteIngredient = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM ingredients WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Ingredient not found.' });
        res.json({ message: 'Ingredient deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Get recipes for a menu
const getRecipes = async (req, res) => {
    try {
        const { menuId } = req.params;
        const result = await pool.query(`
      SELECT mr.*, i.name as ingredient_name, i.unit 
      FROM menu_recipes mr 
      JOIN ingredients i ON mr.ingredient_id = i.id 
      WHERE mr.menu_id = $1
    `, [menuId]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
};

// Set recipes for a menu (replace all)
const setRecipes = async (req, res) => {
    const client = await pool.connect();
    try {
        const { menuId } = req.params;
        const { recipes } = req.body; // [{ ingredient_id, quantity_used }]

        await client.query('BEGIN');
        await client.query('DELETE FROM menu_recipes WHERE menu_id = $1', [menuId]);

        for (const recipe of recipes) {
            await client.query(
                'INSERT INTO menu_recipes (menu_id, ingredient_id, quantity_used) VALUES ($1, $2, $3)',
                [menuId, recipe.ingredient_id, recipe.quantity_used]
            );
        }

        await client.query('COMMIT');

        const result = await pool.query(`
      SELECT mr.*, i.name as ingredient_name, i.unit 
      FROM menu_recipes mr 
      JOIN ingredients i ON mr.ingredient_id = i.id 
      WHERE mr.menu_id = $1
    `, [menuId]);
        res.json(result.rows);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Server error.' });
    } finally {
        client.release();
    }
};

module.exports = { getIngredients, getLowStock, createIngredient, updateIngredient, deleteIngredient, getRecipes, setRecipes };
