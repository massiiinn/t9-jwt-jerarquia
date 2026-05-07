const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const AuditLog = require('../models/AuditLog');

/**
 * POST /api/tasks
 */
exports.createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const task = await Task.create({ ...req.body, user: req.user._id });

    await AuditLog.log(req.user._id, 'tasks:create', task._id.toString(), 'task', 'success',
      { title: task.title, status: task.status, priority: task.priority }, req);

    res.status(201).json({ success: true, data: task.toJSON() });
  } catch (error) {
    await AuditLog.log(req.user._id, 'tasks:create', null, 'task', 'error', { errorMessage: error.message }, req);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/tasks
 */
exports.getAllTasks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);

    res.status(200).json({
      success: true,
      count: tasks.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: tasks.map(t => t.toJSON())
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/tasks/:id
 */
exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    res.status(200).json({ success: true, data: task.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * PUT /api/tasks/:id
 */
exports.updateTask = async (req, res) => {
  try {
    const original = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!original) {
      await AuditLog.log(req.user._id, 'tasks:update', req.params.id, 'task', 'error', { errorMessage: 'Tasca no trobada' }, req);
      return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    }

    const changes = {};
    if (req.body.title && req.body.title !== original.title) changes.title = { old: original.title, new: req.body.title };
    if (req.body.status && req.body.status !== original.status) changes.status = { old: original.status, new: req.body.status };
    if (req.body.priority && req.body.priority !== original.priority) changes.priority = { old: original.priority, new: req.body.priority };
    if (req.body.description !== undefined && req.body.description !== original.description) changes.description = { old: original.description, new: req.body.description };

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    await AuditLog.log(req.user._id, 'tasks:update', task._id.toString(), 'task', 'success', changes, req);

    res.status(200).json({ success: true, data: task.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * DELETE /api/tasks/:id
 */
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) {
      await AuditLog.log(req.user._id, 'tasks:delete', req.params.id, 'task', 'error', { errorMessage: 'Tasca no trobada' }, req);
      return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    }

    await AuditLog.log(req.user._id, 'tasks:delete', task._id.toString(), 'task', 'success', { title: task.title }, req);

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Tasca no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
