const Research = require('../models/Research');
const Project = require('../models/Project');
const { deleteFile } = require('../middleware/fileUpload');

// @desc    Get all research for a project
// @route   GET /api/research/:projectId
// @access  Private
const getResearchByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { page = 1, limit = 10, type, category, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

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
    
    if (type) {
      query.type = type;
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

    const research = await Research.find(query)
      .populate('author', 'name email avatar')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Research.countDocuments(query);

    res.json({
      success: true,
      data: {
        research,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get research by project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get research',
      error: error.message
    });
  }
};

// @desc    Get research by ID
// @route   GET /api/research/item/:id
// @access  Private
const getResearchById = async (req, res) => {
  try {
    const research = await Research.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('project', 'title');
    
    if (!research) {
      return res.status(404).json({
        success: false,
        message: 'Research item not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(research.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Increment access count
    await research.incrementAccess();

    res.json({
      success: true,
      data: { research }
    });
  } catch (error) {
    console.error('Get research by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get research item',
      error: error.message
    });
  }
};

// @desc    Create new research item
// @route   POST /api/research
// @access  Private
const createResearch = async (req, res) => {
  try {
    const { projectId, ...researchData } = req.body;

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

    const research = await Research.create({
      ...researchData,
      project: projectId,
      author: req.user._id
    });

    await research.populate('author', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${projectId}`).emit('research-created', research);
    }

    res.status(201).json({
      success: true,
      message: 'Research item created successfully',
      data: { research }
    });
  } catch (error) {
    console.error('Create research error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create research item',
      error: error.message
    });
  }
};

// @desc    Upload research file
// @route   POST /api/research/upload
// @access  Private
const uploadResearchFile = async (req, res) => {
  try {
    const { projectId, title, description, category, tags, priority } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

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

    // Determine file type based on mime type
    const mimeType = req.file.mimetype;
    let type = 'other';
    
    if (mimeType.startsWith('image/')) {
      type = 'image';
    } else if (mimeType.startsWith('video/')) {
      type = 'video';
    } else if (mimeType.startsWith('audio/')) {
      type = 'audio';
    } else if (mimeType === 'application/pdf') {
      type = 'pdf';
    } else if (mimeType.includes('document') || mimeType.includes('text')) {
      type = 'document';
    }

    const research = await Research.create({
      project: projectId,
      title: title || req.file.originalname,
      description: description || '',
      type,
      category: category || 'reference',
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      priority: priority || 'medium',
      author: req.user._id,
      content: {
        filePath: req.file.path,
        fileName: req.file.filename,
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      }
    });

    await research.populate('author', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${projectId}`).emit('research-created', research);
    }

    res.status(201).json({
      success: true,
      message: 'Research file uploaded successfully',
      data: { research }
    });
  } catch (error) {
    console.error('Upload research file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload research file',
      error: error.message
    });
  }
};

// @desc    Update research item
// @route   PUT /api/research/:id
// @access  Private
const updateResearch = async (req, res) => {
  try {
    const research = await Research.findById(req.params.id);
    
    if (!research) {
      return res.status(404).json({
        success: false,
        message: 'Research item not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(research.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can update
    if (research.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this research item'
      });
    }

    Object.assign(research, req.body);
    await research.save();

    await research.populate('author', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${research.project}`).emit('research-updated', research);
    }

    res.json({
      success: true,
      message: 'Research item updated successfully',
      data: { research }
    });
  } catch (error) {
    console.error('Update research error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update research item',
      error: error.message
    });
  }
};

// @desc    Delete research item
// @route   DELETE /api/research/:id
// @access  Private
const deleteResearch = async (req, res) => {
  try {
    const research = await Research.findById(req.params.id);
    
    if (!research) {
      return res.status(404).json({
        success: false,
        message: 'Research item not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(research.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can delete
    if (research.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this research item'
      });
    }

    // Delete associated file if it exists
    if (research.content.filePath) {
      deleteFile(research.content.filePath);
    }

    await Research.findByIdAndDelete(req.params.id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${research.project}`).emit('research-deleted', { researchId: research._id });
    }

    res.json({
      success: true,
      message: 'Research item deleted successfully'
    });
  } catch (error) {
    console.error('Delete research error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete research item',
      error: error.message
    });
  }
};

// @desc    Get research statistics
// @route   GET /api/research/stats/:projectId
// @access  Private
const getResearchStats = async (req, res) => {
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
    const totalCount = await Research.countDocuments({ project: projectId });
    
    const typeStats = await Research.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    const categoryStats = await Research.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const priorityStats = await Research.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    const stats = {
      totalCount,
      typeBreakdown: typeStats,
      categoryBreakdown: categoryStats,
      priorityBreakdown: priorityStats
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get research stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get research statistics',
      error: error.message
    });
  }
};

module.exports = {
  getResearchByProject,
  getResearchById,
  createResearch,
  uploadResearchFile,
  updateResearch,
  deleteResearch,
  getResearchStats
};