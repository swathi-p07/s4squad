const Script = require('../models/Script');
const Project = require('../models/Project');

// Mock AI suggestion service (replace with actual AI service)
const mockAISuggestionService = async (type, content, context) => {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const suggestions = {
    dialogue: [
      "Consider adding more emotional depth to this dialogue.",
      "This line could be more impactful with a different word choice.",
      "The character's voice seems inconsistent here."
    ],
    structure: [
      "This scene might work better earlier in the script.",
      "Consider adding a transition between these scenes.",
      "The pacing could be improved with additional action beats."
    ],
    character: [
      "This character needs more development in this scene.",
      "Consider adding a character arc element here.",
      "The character's motivation could be clearer."
    ],
    scene: [
      "This scene could benefit from more visual description.",
      "Consider adding environmental details to enhance atmosphere.",
      "The scene transition could be smoother."
    ],
    description: [
      "This description could be more vivid and specific.",
      "Consider using more active voice in the action lines.",
      "The scene setting could be more detailed."
    ]
  };

  const typeSuggestions = suggestions[type] || suggestions.dialogue;
  const randomSuggestion = typeSuggestions[Math.floor(Math.random() * typeSuggestions.length)];

  return {
    suggestion: randomSuggestion,
    confidence: 0.8 + Math.random() * 0.2, // 0.8 to 1.0
    context: context || 'General suggestion'
  };
};

// @desc    Get all scripts for a project
// @route   GET /api/scripts/:projectId
// @access  Private
const getScriptsByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { page = 1, limit = 10, status, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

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
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'content.text': { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const scripts = await Script.find(query)
      .populate('author', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Script.countDocuments(query);

    res.json({
      success: true,
      data: {
        scripts,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get scripts by project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get scripts',
      error: error.message
    });
  }
};

// @desc    Get script by ID
// @route   GET /api/scripts/item/:id
// @access  Private
const getScriptById = async (req, res) => {
  try {
    const script = await Script.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .populate('project', 'title');
    
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { script }
    });
  } catch (error) {
    console.error('Get script by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get script',
      error: error.message
    });
  }
};

// @desc    Create new script
// @route   POST /api/scripts
// @access  Private
const createScript = async (req, res) => {
  try {
    const { projectId, ...scriptData } = req.body;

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

    const script = await Script.create({
      ...scriptData,
      project: projectId,
      author: req.user._id
    });

    // Update metadata
    script.updateMetadata();
    await script.save();

    await script.populate('author', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${projectId}`).emit('script-created', script);
    }

    res.status(201).json({
      success: true,
      message: 'Script created successfully',
      data: { script }
    });
  } catch (error) {
    console.error('Create script error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create script',
      error: error.message
    });
  }
};

// @desc    Update script
// @route   PUT /api/scripts/:id
// @access  Private
const updateScript = async (req, res) => {
  try {
    const script = await Script.findById(req.params.id);
    
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!script.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this script'
      });
    }

    // Update script data
    if (req.body.content) {
      script.content = { ...script.content, ...req.body.content };
      script.updateMetadata();
    }

    Object.assign(script, req.body);
    await script.save();

    await script.populate('author', 'name email avatar');
    await script.populate('collaborators.user', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${script.project}`).emit('script-updated', script);
    }

    res.json({
      success: true,
      message: 'Script updated successfully',
      data: { script }
    });
  } catch (error) {
    console.error('Update script error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update script',
      error: error.message
    });
  }
};

// @desc    Delete script
// @route   DELETE /api/scripts/:id
// @access  Private
const deleteScript = async (req, res) => {
  try {
    const script = await Script.findById(req.params.id);
    
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can delete
    if (script.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this script'
      });
    }

    await Script.findByIdAndDelete(req.params.id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${script.project}`).emit('script-deleted', { scriptId: script._id });
    }

    res.json({
      success: true,
      message: 'Script deleted successfully'
    });
  } catch (error) {
    console.error('Delete script error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete script',
      error: error.message
    });
  }
};

// @desc    Add collaborator to script
// @route   POST /api/scripts/:id/collaborators
// @access  Private
const addCollaborator = async (req, res) => {
  try {
    const { userId, role, permissions } = req.body;
    const script = await Script.findById(req.params.id);
    
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can add collaborators
    if (script.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add collaborators'
      });
    }

    const collaborator = script.addCollaborator(userId, role, permissions);
    await script.save();

    await script.populate('collaborators.user', 'name email avatar');

    res.json({
      success: true,
      message: 'Collaborator added successfully',
      data: { script }
    });
  } catch (error) {
    console.error('Add collaborator error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add collaborator',
      error: error.message
    });
  }
};

// @desc    Get AI suggestions for script
// @route   POST /api/scripts/ai-suggest
// @access  Private
const getAISuggestions = async (req, res) => {
  try {
    const { scriptId, type, content, context } = req.body;

    // Check if user has access to the script
    const script = await Script.findById(scriptId);
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get AI suggestion
    const suggestion = await mockAISuggestionService(type, content, context);

    // Add suggestion to script
    script.addAISuggestion(suggestion);
    await script.save();

    res.json({
      success: true,
      message: 'AI suggestion generated successfully',
      data: { suggestion }
    });
  } catch (error) {
    console.error('Get AI suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get AI suggestions',
      error: error.message
    });
  }
};

// @desc    Accept AI suggestion
// @route   PUT /api/scripts/:id/suggestions/:suggestionId/accept
// @access  Private
const acceptAISuggestion = async (req, res) => {
  try {
    const { suggestionId } = req.params;
    const script = await Script.findById(req.params.id);
    
    if (!script) {
      return res.status(404).json({
        success: false,
        message: 'Script not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(script.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Find and accept suggestion
    const suggestion = script.aiSuggestions.id(suggestionId);
    if (!suggestion) {
      return res.status(404).json({
        success: false,
        message: 'Suggestion not found'
      });
    }

    suggestion.accepted = true;
    await script.save();

    res.json({
      success: true,
      message: 'Suggestion accepted successfully',
      data: { suggestion }
    });
  } catch (error) {
    console.error('Accept AI suggestion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to accept suggestion',
      error: error.message
    });
  }
};

// @desc    Get script statistics
// @route   GET /api/scripts/stats/:projectId
// @access  Private
const getScriptStats = async (req, res) => {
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
    const totalCount = await Script.countDocuments({ project: projectId });
    
    const statusStats = await Script.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const formatStats = await Script.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$content.format', count: { $sum: 1 } } }
    ]);

    // Calculate total word count
    const wordCountStats = await Script.aggregate([
      { $match: { project: project._id } },
      { $group: { 
        _id: null, 
        totalWords: { $sum: '$metadata.wordCount' },
        totalPages: { $sum: '$metadata.pageCount' },
        avgWords: { $avg: '$metadata.wordCount' }
      } }
    ]);

    const stats = {
      totalCount,
      statusBreakdown: statusStats,
      formatBreakdown: formatStats,
      wordCount: wordCountStats[0] || { totalWords: 0, totalPages: 0, avgWords: 0 }
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get script stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get script statistics',
      error: error.message
    });
  }
};

module.exports = {
  getScriptsByProject,
  getScriptById,
  createScript,
  updateScript,
  deleteScript,
  addCollaborator,
  getAISuggestions,
  acceptAISuggestion,
  getScriptStats
};