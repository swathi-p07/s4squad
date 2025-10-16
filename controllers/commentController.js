const Comment = require('../models/Comment');
const Project = require('../models/Project');

// @desc    Get comments for a target
// @route   GET /api/comments/:targetType/:targetId
// @access  Private
const getComments = async (req, res) => {
  try {
    const { targetType, targetId } = req.params;
    const { page = 1, limit = 20, threadId } = req.query;

    // Check if user has access to the project
    const project = await Project.findOne({
      $or: [
        { _id: targetId },
        { 'research': targetId },
        { 'transcripts': targetId },
        { 'scripts': targetId },
        { 'storyboards': targetId }
      ]
    });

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
    let query = {
      'target.type': targetType,
      'target.id': targetId,
      status: 'active'
    };

    if (threadId) {
      query.threadId = threadId;
    }

    const comments = await Comment.find(query)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email avatar')
      .sort({ createdAt: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Comment.countDocuments(query);

    res.json({
      success: true,
      data: {
        comments,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comments',
      error: error.message
    });
  }
};

// @desc    Get comment by ID
// @route   GET /api/comments/item/:id
// @access  Private
const getCommentById = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email avatar')
      .populate('project', 'title');
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(comment.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { comment }
    });
  } catch (error) {
    console.error('Get comment by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comment',
      error: error.message
    });
  }
};

// @desc    Create new comment
// @route   POST /api/comments
// @access  Private
const createComment = async (req, res) => {
  try {
    const { target, content, parentComment, mentions, visibility } = req.body;

    // Check if user has access to the project
    const project = await Project.findOne({
      $or: [
        { _id: target.id },
        { 'research': target.id },
        { 'transcripts': target.id },
        { 'scripts': target.id },
        { 'storyboards': target.id }
      ]
    });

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

    const comment = await Comment.create({
      content,
      author: req.user._id,
      project: project._id,
      target,
      parentComment: parentComment || null,
      mentions: mentions || [],
      visibility: visibility || 'team'
    });

    await comment.populate('author', 'name email avatar');
    await comment.populate('mentions', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('comment-created', comment);
    }

    res.status(201).json({
      success: true,
      message: 'Comment created successfully',
      data: { comment }
    });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create comment',
      error: error.message
    });
  }
};

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(comment.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author can update
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this comment'
      });
    }

    await comment.editComment(content);
    await comment.populate('author', 'name email avatar');
    await comment.populate('mentions', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${comment.project}`).emit('comment-updated', comment);
    }

    res.json({
      success: true,
      message: 'Comment updated successfully',
      data: { comment }
    });
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update comment',
      error: error.message
    });
  }
};

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(comment.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can delete
    if (comment.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment'
      });
    }

    await comment.deleteComment();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${comment.project}`).emit('comment-deleted', { commentId: comment._id });
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment',
      error: error.message
    });
  }
};

// @desc    Add reaction to comment
// @route   POST /api/comments/:id/reactions
// @access  Private
const addReaction = async (req, res) => {
  try {
    const { type } = req.body;
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(comment.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await comment.addReaction(req.user._id, type);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${comment.project}`).emit('comment-reaction-added', {
        commentId: comment._id,
        userId: req.user._id,
        type
      });
    }

    res.json({
      success: true,
      message: 'Reaction added successfully'
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add reaction',
      error: error.message
    });
  }
};

// @desc    Remove reaction from comment
// @route   DELETE /api/comments/:id/reactions
// @access  Private
const removeReaction = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(comment.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await comment.removeReaction(req.user._id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${comment.project}`).emit('comment-reaction-removed', {
        commentId: comment._id,
        userId: req.user._id
      });
    }

    res.json({
      success: true,
      message: 'Reaction removed successfully'
    });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove reaction',
      error: error.message
    });
  }
};

// @desc    Get comment statistics
// @route   GET /api/comments/stats/:projectId
// @access  Private
const getCommentStats = async (req, res) => {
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
    const totalCount = await Comment.countDocuments({ project: projectId, status: 'active' });
    
    const targetTypeStats = await Comment.aggregate([
      { $match: { project: project._id, status: 'active' } },
      { $group: { _id: '$target.type', count: { $sum: 1 } } }
    ]);

    const visibilityStats = await Comment.aggregate([
      { $match: { project: project._id, status: 'active' } },
      { $group: { _id: '$visibility', count: { $sum: 1 } } }
    ]);

    // Get most active commenters
    const topCommenters = await Comment.aggregate([
      { $match: { project: project._id, status: 'active' } },
      { $group: { _id: '$author', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { 'user.name': 1, 'user.email': 1, count: 1 } }
    ]);

    const stats = {
      totalCount,
      targetTypeBreakdown: targetTypeStats,
      visibilityBreakdown: visibilityStats,
      topCommenters
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get comment stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comment statistics',
      error: error.message
    });
  }
};

module.exports = {
  getComments,
  getCommentById,
  createComment,
  updateComment,
  deleteComment,
  addReaction,
  removeReaction,
  getCommentStats
};