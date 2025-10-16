const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

// @desc    Get all tasks for a project
// @route   GET /api/tasks/:projectId
// @access  Private
const getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { page = 1, limit = 20, status, priority, assignee, category, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    // Check if user has access to the project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Build query
    let query = { project: projectId };
    
    if (status) {
      query.status = status;
    }
    
    if (priority) {
      query.priority = priority;
    }
    
    if (assignee) {
      query.assignee = assignee;
    }
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'title')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Task.countDocuments(query);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get tasks by project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tasks',
      error: error.message
    });
  }
};

// @desc    Get task by ID
// @route   GET /api/tasks/item/:id
// @access  Private
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'title');
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { task }
    });
  } catch (error) {
    console.error('Get task by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get task',
      error: error.message
    });
  }
};

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
  try {
    const { projectId, ...taskData } = req.body;

    // Check if user has access to the project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if assignee exists and has access to project
    if (taskData.assignee) {
      const assignee = await User.findById(taskData.assignee);
      if (!assignee) {
        return res.status(404).json({
          success: false,
          message: 'Assignee not found'
        });
      }

      if (!project.hasAccess(taskData.assignee)) {
        return res.status(400).json({
          success: false,
          message: 'Assignee does not have access to this project'
        });
      }
    }

    const task = await Task.create({
      ...taskData,
      project: projectId,
      creator: req.user._id
    });

    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${projectId}`).emit('task-created', task);
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create task',
      error: error.message
    });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only assignee, creator, or project owner can update
    const canUpdate = task.assignee.toString() === req.user._id.toString() ||
                     task.creator.toString() === req.user._id.toString() ||
                     project.owner.toString() === req.user._id.toString();

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this task'
      });
    }

    Object.assign(task, req.body);
    await task.save();

    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('task-updated', task);
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update task',
      error: error.message
    });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only creator or project owner can delete
    if (task.creator.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this task'
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('task-deleted', { taskId: task._id });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete task',
      error: error.message
    });
  }
};

// @desc    Update task status
// @route   PUT /api/tasks/:id/status
// @access  Private
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only assignee, creator, or project owner can update status
    const canUpdate = task.assignee.toString() === req.user._id.toString() ||
                     task.creator.toString() === req.user._id.toString() ||
                     project.owner.toString() === req.user._id.toString();

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this task status'
      });
    }

    await task.updateStatus(status);
    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('task-status-updated', {
        taskId: task._id,
        status: task.status,
        task
      });
    }

    res.json({
      success: true,
      message: 'Task status updated successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Update task status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update task status',
      error: error.message
    });
  }
};

// @desc    Add subtask
// @route   POST /api/tasks/:id/subtasks
// @access  Private
const addSubtask = async (req, res) => {
  try {
    const { title } = req.body;
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only assignee, creator, or project owner can add subtasks
    const canUpdate = task.assignee.toString() === req.user._id.toString() ||
                     task.creator.toString() === req.user._id.toString() ||
                     project.owner.toString() === req.user._id.toString();

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add subtasks to this task'
      });
    }

    await task.addSubtask(title);
    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('subtask-added', {
        taskId: task._id,
        subtasks: task.subtasks
      });
    }

    res.json({
      success: true,
      message: 'Subtask added successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Add subtask error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add subtask',
      error: error.message
    });
  }
};

// @desc    Complete subtask
// @route   PUT /api/tasks/:id/subtasks/:subtaskIndex/complete
// @access  Private
const completeSubtask = async (req, res) => {
  try {
    const { subtaskIndex } = req.params;
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only assignee, creator, or project owner can complete subtasks
    const canUpdate = task.assignee.toString() === req.user._id.toString() ||
                     task.creator.toString() === req.user._id.toString() ||
                     project.owner.toString() === req.user._id.toString();

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to complete subtasks for this task'
      });
    }

    await task.completeSubtask(parseInt(subtaskIndex));
    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('subtask-completed', {
        taskId: task._id,
        subtaskIndex: parseInt(subtaskIndex),
        task
      });
    }

    res.json({
      success: true,
      message: 'Subtask completed successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Complete subtask error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete subtask',
      error: error.message
    });
  }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
const addComment = async (req, res) => {
  try {
    const { content } = req.body;
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await task.addComment(content, req.user._id);
    await task.populate('assignee', 'name email avatar');
    await task.populate('creator', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${task.project}`).emit('task-comment-added', {
        taskId: task._id,
        comments: task.comments
      });
    }

    res.json({
      success: true,
      message: 'Comment added successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add comment',
      error: error.message
    });
  }
};

// @desc    Get overdue tasks
// @route   GET /api/tasks/overdue/:userId?
// @access  Private
const getOverdueTasks = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUser = req.user;

    // If userId is provided, check if it's the current user or admin
    if (userId && userId !== currentUser._id.toString() && currentUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view other users\' overdue tasks'
      });
    }

    const targetUserId = userId || currentUser._id;
    const tasks = await Task.getOverdueTasks(targetUserId);

    res.json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    console.error('Get overdue tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get overdue tasks',
      error: error.message
    });
  }
};

// @desc    Get tasks due soon
// @route   GET /api/tasks/due-soon/:userId?
// @access  Private
const getTasksDueSoon = async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 7 } = req.query;
    const currentUser = req.user;

    // If userId is provided, check if it's the current user or admin
    if (userId && userId !== currentUser._id.toString() && currentUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view other users\' tasks'
      });
    }

    const targetUserId = userId || currentUser._id;
    const tasks = await Task.getTasksDueSoon(targetUserId, parseInt(days));

    res.json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    console.error('Get tasks due soon error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tasks due soon',
      error: error.message
    });
  }
};

// @desc    Get task statistics
// @route   GET /api/tasks/stats/:projectId
// @access  Private
const getTaskStats = async (req, res) => {
  try {
    const { projectId } = req.params;

    // Check if user has access to the project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get statistics
    const totalCount = await Task.countDocuments({ project: projectId });
    
    const statusStats = await Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const priorityStats = await Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    const categoryStats = await Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Get overdue tasks count
    const overdueCount = await Task.countDocuments({
      project: projectId,
      dueDate: { $lt: new Date() },
      status: { $nin: ['completed', 'cancelled'] }
    });

    const stats = {
      totalCount,
      overdueCount,
      statusBreakdown: statusStats,
      priorityBreakdown: priorityStats,
      categoryBreakdown: categoryStats
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get task stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get task statistics',
      error: error.message
    });
  }
};

module.exports = {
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
};