const Project = require('../models/Project');
const User = require('../models/User');

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status, category, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const userId = req.user._id;
    
    // Build query - user can see their own projects and projects they're a member of
    let query = {
      $or: [
        { owner: userId },
        { 'teamMembers.user': userId }
      ]
    };
    
    if (search) {
      query.$and = [
        query,
        {
          $or: [
            { title: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { tags: { $in: [new RegExp(search, 'i')] } }
          ]
        }
      ];
    }
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = category;
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const projects = await Project.find(query)
      .populate('owner', 'name email avatar')
      .populate('teamMembers.user', 'name email avatar')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      data: {
        projects,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get projects',
      error: error.message
    });
  }
};

// @desc    Get project by ID
// @route   GET /api/projects/:id
// @access  Private
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('teamMembers.user', 'name email avatar role joinedAt');
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to this project
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { project }
    });
  } catch (error) {
    console.error('Get project by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get project',
      error: error.message
    });
  }
};

// @desc    Create new project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res) => {
  try {
    const projectData = {
      ...req.body,
      owner: req.user._id
    };

    const project = await Project.create(projectData);
    
    // Add owner as team member
    project.teamMembers.push({
      user: req.user._id,
      role: 'owner'
    });
    
    await project.save();

    // Populate the project data
    await project.populate('owner', 'name email avatar');
    await project.populate('teamMembers.user', 'name email avatar role joinedAt');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('project-created', project);
    }

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: { project }
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create project',
      error: error.message
    });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to update this project
    const userRole = project.getUserRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'editor')) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this project'
      });
    }

    // Update project
    Object.assign(project, req.body);
    project.metadata.lastActivity = new Date();
    
    await project.save();

    // Populate the project data
    await project.populate('owner', 'name email avatar');
    await project.populate('teamMembers.user', 'name email avatar role joinedAt');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('project-updated', project);
    }

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: { project }
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update project',
      error: error.message
    });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Only owner can delete project
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can delete the project'
      });
    }

    await Project.findByIdAndDelete(req.params.id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('project-deleted', { projectId: project._id });
    }

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete project',
      error: error.message
    });
  }
};

// @desc    Add team member to project
// @route   POST /api/projects/:id/team
// @access  Private
const addTeamMember = async (req, res) => {
  try {
    const { userId, role = 'editor' } = req.body;
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Only owner can add team members
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can add team members'
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user is already a team member
    const existingMember = project.teamMembers.find(member => member.user.toString() === userId);
    if (existingMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a team member'
      });
    }

    // Add team member
    project.teamMembers.push({
      user: userId,
      role
    });

    await project.save();

    // Populate the project data
    await project.populate('teamMembers.user', 'name email avatar role joinedAt');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('team-member-added', {
        projectId: project._id,
        member: project.teamMembers[project.teamMembers.length - 1]
      });
    }

    res.json({
      success: true,
      message: 'Team member added successfully',
      data: { project }
    });
  } catch (error) {
    console.error('Add team member error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add team member',
      error: error.message
    });
  }
};

// @desc    Remove team member from project
// @route   DELETE /api/projects/:id/team/:memberId
// @access  Private
const removeTeamMember = async (req, res) => {
  try {
    const { memberId } = req.params;
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Only owner can remove team members
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can remove team members'
      });
    }

    // Find and remove team member
    const memberIndex = project.teamMembers.findIndex(member => member._id.toString() === memberId);
    if (memberIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Team member not found'
      });
    }

    project.teamMembers.splice(memberIndex, 1);
    await project.save();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${project._id}`).emit('team-member-removed', {
        projectId: project._id,
        memberId
      });
    }

    res.json({
      success: true,
      message: 'Team member removed successfully',
      data: { project }
    });
  } catch (error) {
    console.error('Remove team member error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove team member',
      error: error.message
    });
  }
};

// @desc    Get project statistics
// @route   GET /api/projects/:id/stats
// @access  Private
const getProjectStats = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to this project
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get counts for different modules
    const Research = require('../models/Research');
    const Transcript = require('../models/Transcript');
    const Script = require('../models/Script');
    const Storyboard = require('../models/Storyboard');
    const Task = require('../models/Task');

    const [researchCount, transcriptCount, scriptCount, storyboardCount, taskCount] = await Promise.all([
      Research.countDocuments({ project: project._id }),
      Transcript.countDocuments({ project: project._id }),
      Script.countDocuments({ project: project._id }),
      Storyboard.countDocuments({ project: project._id }),
      Task.countDocuments({ project: project._id })
    ]);

    const stats = {
      project: {
        id: project._id,
        title: project.title,
        status: project.status,
        progress: project.progress,
        teamSize: project.teamMembers.length
      },
      counts: {
        research: researchCount,
        transcripts: transcriptCount,
        scripts: scriptCount,
        storyboards: storyboardCount,
        tasks: taskCount
      },
      metadata: project.metadata
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get project stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get project statistics',
      error: error.message
    });
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
  getProjectStats
};