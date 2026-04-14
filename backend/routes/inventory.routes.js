const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const { getIngredients, getLowStock, createIngredient, updateIngredient, deleteIngredient, getRecipes, setRecipes } = require('../controllers/inventory.controller');

router.get('/', auth, adminOnly, getIngredients);
router.get('/low-stock', auth, adminOnly, getLowStock);
router.post('/', auth, adminOnly, createIngredient);
router.put('/:id', auth, adminOnly, updateIngredient);
router.delete('/:id', auth, adminOnly, deleteIngredient);
router.get('/recipes/:menuId', auth, adminOnly, getRecipes);
router.put('/recipes/:menuId', auth, adminOnly, setRecipes);

module.exports = router;
