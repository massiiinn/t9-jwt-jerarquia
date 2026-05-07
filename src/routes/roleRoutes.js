const express = require('express');
const router = express.Router();
const roleController = require('../controllers/roleController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission } = require('../middleware/roleMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');
const { createRoleValidators } = require('../utils/validators');

router.use(authMiddleware, rateLimiter);

router.get('/',                      roleController.getAllRoles);
router.get('/:id',                   roleController.getRoleById);
router.get('/:id/hierarchy',         roleController.getRoleHierarchy);
router.get('/:id/permissions',       roleController.getRolePermissions);
router.post('/',    checkPermission('roles:manage'), createRoleValidators, roleController.createRole);
router.put('/:id',  checkPermission('roles:manage'), roleController.updateRole);
router.delete('/:id', checkPermission('roles:manage'), roleController.deleteRole);

module.exports = router;
