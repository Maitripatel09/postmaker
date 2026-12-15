const express = require('express');
const router = express.Router();

const controller = require('../controllers/templateController');
const requireAdminKey = require('../middleware/requireAdminKey');

// ---------- Public ----------
router.get('/', controller.listTemplates);
// Must be declared before '/:id' so "categories", "for-today", "upcoming-festivals" are not treated as ids
router.get('/categories', controller.listCategories);
router.get('/for-today', controller.getForToday);
router.get('/upcoming-festivals', controller.getUpcomingFestivals);
router.post('/export-video', controller.exportEditedVideo);
router.get('/:id', controller.getTemplate);

// ---------- Admin (x-template-admin-key header required) ----------
router.post('/regenerate-festival', requireAdminKey, controller.regenerateFestivalTemplates);
router.post('/sync-cloudinary', requireAdminKey, controller.syncCloudinary);
router.post('/upload-cloudinary', requireAdminKey, controller.uploadToCloudinaryAndSave);
router.post('/', requireAdminKey, controller.createTemplate);
router.post('/import', requireAdminKey, controller.importTemplates);
router.put('/:id', requireAdminKey, controller.updateTemplate);
router.delete('/:id', requireAdminKey, controller.deleteTemplate);

module.exports = router;