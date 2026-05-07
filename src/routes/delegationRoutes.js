const express = require('express');
const router = express.Router();
const delegationController = require('../controllers/delegationController');
const authMiddleware = require('../middleware/authMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');
const { createDelegationValidators } = require('../utils/validators');

router.use(authMiddleware, rateLimiter);

router.get('/',                      delegationController.getAllDelegations);
router.get('/user/:userId',          delegationController.getUserDelegations);
router.get('/:id',                   delegationController.getDelegationById);
router.post('/',    createDelegationValidators, delegationController.createDelegation);
router.put('/:id',                   delegationController.updateDelegation);
router.delete('/:id',                delegationController.revokeDelegation);

module.exports = router;
