const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission } = require('../middleware/roleMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');

router.use(authMiddleware, rateLimiter, checkPermission('audit:view'));

router.get('/logs',              auditController.getAuditLogs);
router.get('/logs/:id',          auditController.getAuditLogById);
router.get('/stats',             auditController.getAuditStats);
router.get('/stats/user/:userId',auditController.getUserAuditStats);
router.get('/export',            auditController.exportAuditLogs);

module.exports = router;
