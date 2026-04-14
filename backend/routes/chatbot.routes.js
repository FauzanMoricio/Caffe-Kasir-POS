const express = require('express');
const router = express.Router();
const multer = require('multer');
const chatbotController = require('../controllers/chatbot.controller');
const { auth, adminOnly } = require('../middleware/auth');

// Multer setup for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// User route
router.post('/', auth, chatbotController.chatWithAI);

// Admin routes for knowledge base
router.get('/knowledge', auth, adminOnly, chatbotController.getKnowledgeList);
router.post('/knowledge', auth, adminOnly, upload.single('file'), chatbotController.uploadKnowledge);
router.patch('/knowledge/:id', auth, adminOnly, chatbotController.updateKnowledgeRole);
router.get('/knowledge/:id/download', auth, adminOnly, chatbotController.downloadKnowledge);
router.delete('/knowledge/:id', auth, adminOnly, chatbotController.deleteKnowledge);

module.exports = router;
