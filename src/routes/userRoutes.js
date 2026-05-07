const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission, requireLevel } = require('../middleware/roleMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');

router.use(authMiddleware, rateLimiter);

router.get('/',                      checkPermission('users:view'),   userController.getAllUsers);
router.get('/:id',                                                    userController.getUserById);
router.put('/:id',                                                    userController.updateUser);
router.delete('/:id',                requireLevel(4),                 userController.deleteUser);
router.get('/:id/permissions',                                        userController.getUserPermissions);

module.exports = router;
