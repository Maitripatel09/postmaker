const express = require('express');
const router = express.Router();

const aiController = require('../controllers/aiController');
const requireAdminKey = require('../middleware/requireAdminKey');

// Public capability probe (exposes enabled flags only, never API keys)
router.get('/capabilities', aiController.getCapabilities);

// Authenticated user generation endpoints (Bearer token verified inside controller)
router.post('/text-to-image', aiController.createTextToImage);
router.post('/text-to-video', aiController.createTextToVideo);
router.post('/image-to-video', aiController.createImageToVideo);
router.get('/history', aiController.getHistory);
router.delete('/history/:id', aiController.deleteHistoryItem);

// Admin bulk template generation endpoint (x-template-admin-key required)
router.post('/admin/bulk-generate', requireAdminKey, aiController.adminBulkGenerate);

module.exports = router;
