const express = require('express');
const router = express.Router();
const {
  getTasksByProject,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  addSubtask,
  completeSubtask,
  addComment,
  getOverdueTasks,
  getTasksDueSoon,
  getTaskStats
} = require('../controllers/taskController');
const { authenticateToken } = require('../middleware/auth');
const { validate, taskSchemas } = require('../middleware/validation');

// All routes are protected
router.use(authenticateToken);

// Get tasks by project
router.get('/:projectId', getTasksByProject);

// Get task by ID
router.get('/item/:id', getTaskById);

// Create task
router.post('/', validate(taskSchemas.create), createTask);

// Update task
router.put('/:id', validate(taskSchemas.update), updateTask);

// Delete task
router.delete('/:id', deleteTask);

// Update task status
router.put('/:id/status', updateTaskStatus);

// Add subtask
router.post('/:id/subtasks', addSubtask);

// Complete subtask
router.put('/:id/subtasks/:subtaskIndex/complete', completeSubtask);

// Add comment
router.post('/:id/comments', addComment);

// Get overdue tasks
router.get('/overdue/:userId?', getOverdueTasks);

// Get tasks due soon
router.get('/due-soon/:userId?', getTasksDueSoon);

// Get task statistics
router.get('/stats/:projectId', getTaskStats);

module.exports = router;