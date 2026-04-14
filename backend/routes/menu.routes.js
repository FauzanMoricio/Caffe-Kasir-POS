const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const {
    getCategories, createCategory, updateCategory, deleteCategory,
    getMenus, getAvailableMenus, createMenu, updateMenu, deleteMenu,
    getPublicMenus
} = require('../controllers/menu.controller');

const upload = require('../middleware/upload');

// Public Menu (No Auth required)
router.get('/public', getPublicMenus);

// Categories
router.get('/categories', auth, getCategories);
router.post('/categories', auth, adminOnly, createCategory);
router.put('/categories/:id', auth, adminOnly, updateCategory);
router.delete('/categories/:id', auth, adminOnly, deleteCategory);

// Menus
router.get('/menus', auth, getMenus);
router.get('/menus/available', auth, getAvailableMenus);
router.post('/menus', auth, adminOnly, createMenu);
router.put('/menus/:id', auth, adminOnly, updateMenu);
router.delete('/menus/:id', auth, adminOnly, deleteMenu);

// Image Upload
router.post('/upload', auth, adminOnly, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
    const imageUrl = `/public/uploads/menus/${req.file.filename}`;
    res.json({ imageUrl });
});

module.exports = router;
