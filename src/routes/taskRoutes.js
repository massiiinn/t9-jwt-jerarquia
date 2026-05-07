const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission } = require('../middleware/roleMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');
const { createTaskValidators } = require('../utils/validators');

router.use(authMiddleware, rateLimiter);

router.get('/',      checkPermission('tasks:read_own'),   taskController.getAllTasks);
router.get('/:id',   checkPermission('tasks:read_own'),   taskController.getTaskById);
router.post('/',     checkPermission('tasks:create'),     createTaskValidators, taskController.createTask);
router.put('/:id',   checkPermission('tasks:update_own'), taskController.updateTask);
router.delete('/:id',checkPermission('tasks:delete_own'), taskController.deleteTask);

module.exports = router;
