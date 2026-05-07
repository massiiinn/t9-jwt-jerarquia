const { body, param } = require('express-validator');

// Validadors de registre
const registerValidators = [
  body('email').isEmail().withMessage('Email invàlid').normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('La contrasenya ha de tenir mínim 6 caràcters')
    .matches(/[A-Z]/).withMessage('Ha de contenir almenys una lletra majúscula')
    .matches(/[0-9]/).withMessage('Ha de contenir almenys un número'),
  body('firstName').optional().trim().notEmpty().withMessage('El nom no pot estar buit'),
  body('lastName').optional().trim().notEmpty().withMessage('El cognom no pot estar buit')
];

// Validadors de login
const loginValidators = [
  body('email').isEmail().withMessage('Email invàlid').normalizeEmail(),
  body('password').notEmpty().withMessage('La contrasenya és obligatòria')
];

// Validadors de refresh token
const refreshValidators = [
  body('refreshToken').notEmpty().withMessage('El refreshToken és obligatori')
];

// Validadors de forgot password
const forgotPasswordValidators = [
  body('email').isEmail().withMessage('Email invàlid').normalizeEmail()
];

// Validadors de reset password
const resetPasswordValidators = [
  body('newPassword')
    .isLength({ min: 6 }).withMessage('La contrasenya ha de tenir mínim 6 caràcters')
    .matches(/[A-Z]/).withMessage('Ha de contenir almenys una lletra majúscula')
    .matches(/[0-9]/).withMessage('Ha de contenir almenys un número'),
  param('token').notEmpty().withMessage('El token és obligatori')
];

// Validadors de creació de rol
const createRoleValidators = [
  body('name').notEmpty().withMessage('El nom del rol és obligatori').trim(),
  body('level').isInt({ min: 1, max: 5 }).withMessage('El nivell ha de ser entre 1 i 5'),
  body('description').optional().trim()
];

// Validadors de creació de permís
const createPermissionValidators = [
  body('name').notEmpty().withMessage('El nom del permís és obligatori').trim().toLowerCase(),
  body('description').notEmpty().withMessage('La descripció és obligatòria').trim(),
  body('category').notEmpty().withMessage('La categoria és obligatòria').trim().toLowerCase()
    .isIn(['tasks', 'users', 'roles', 'permissions', 'audit', 'delegations', 'system'])
    .withMessage('Categoria invàlida')
];

// Validadors de delegació
const createDelegationValidators = [
  body('toUserId').notEmpty().withMessage("L'usuari destí és obligatori").isMongoId().withMessage('ID invàlid'),
  body('permission').notEmpty().withMessage('El permís és obligatori'),
  body('daysValid').isInt({ min: 1 }).withMessage('Els dies han de ser un enter positiu'),
  body('reason').optional().trim()
];

// Validadors de tasca
const createTaskValidators = [
  body('title').notEmpty().withMessage('El títol és obligatori').trim(),
  body('description').optional().trim(),
  body('status').optional().isIn(['pending', 'in_progress', 'completed', 'cancelled'])
    .withMessage('Estat invàlid'),
  body('priority').optional().isIn(['low', 'medium', 'high'])
    .withMessage('Prioritat invàlida')
];

module.exports = {
  registerValidators,
  loginValidators,
  refreshValidators,
  forgotPasswordValidators,
  resetPasswordValidators,
  createRoleValidators,
  createPermissionValidators,
  createDelegationValidators,
  createTaskValidators
};
