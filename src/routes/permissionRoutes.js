const express = require('express');
const router = express.Router();
const permissionController = require('../controllers/permissionController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission } = require('../middleware/roleMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');
const { createPermissionValidators } = require('../utils/validators');

router.use(authMiddleware, rateLimiter);

router.get('/',      permissionController.getAllPermissions);
router.get('/:id',   permissionController.getPermissionById);
router.post('/',     checkPermission('permissions:manage'), createPermissionValidators, permissionController.createPermission);
router.put('/:id',   checkPermission('permissions:manage'), permissionController.updatePermission);
router.delete('/:id',checkPermission('permissions:manage'), permissionController.deletePermission);

module.exports = router;
