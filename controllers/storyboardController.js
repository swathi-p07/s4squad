const Storyboard = require('../models/Storyboard');
const Project = require('../models/Project');
const { deleteFile } = require('../middleware/fileUpload');

// @desc    Get all storyboards for a project
// @route   GET /api/storyboards/:projectId
// @access  Private
const getStoryboardsByProject = async (req, res) => {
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
        { 'scenes.title': { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const storyboards = await Storyboard.find(query)
      .populate('author', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Storyboard.countDocuments(query);

    res.json({
      success: true,
      data: {
        storyboards,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get storyboards by project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get storyboards',
      error: error.message
    });
  }
};

// @desc    Get storyboard by ID
// @route   GET /api/storyboards/item/:id
// @access  Private
const getStoryboardById = async (req, res) => {
  try {
    const storyboard = await Storyboard.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .populate('project', 'title');
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { storyboard }
    });
  } catch (error) {
    console.error('Get storyboard by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get storyboard',
      error: error.message
    });
  }
};

// @desc    Create new storyboard
// @route   POST /api/storyboards
// @access  Private
const createStoryboard = async (req, res) => {
  try {
    const { projectId, ...storyboardData } = req.body;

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

    const storyboard = await Storyboard.create({
      ...storyboardData,
      project: projectId,
      author: req.user._id
    });

    // Update metadata
    storyboard.updateMetadata();
    await storyboard.save();

    await storyboard.populate('author', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${projectId}`).emit('storyboard-created', storyboard);
    }

    res.status(201).json({
      success: true,
      message: 'Storyboard created successfully',
      data: { storyboard }
    });
  } catch (error) {
    console.error('Create storyboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create storyboard',
      error: error.message
    });
  }
};

// @desc    Update storyboard
// @route   PUT /api/storyboards/:id
// @access  Private
const updateStoryboard = async (req, res) => {
  try {
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!storyboard.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this storyboard'
      });
    }

    Object.assign(storyboard, req.body);
    storyboard.updateMetadata();
    await storyboard.save();

    await storyboard.populate('author', 'name email avatar');
    await storyboard.populate('collaborators.user', 'name email avatar');

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('storyboard-updated', storyboard);
    }

    res.json({
      success: true,
      message: 'Storyboard updated successfully',
      data: { storyboard }
    });
  } catch (error) {
    console.error('Update storyboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update storyboard',
      error: error.message
    });
  }
};

// @desc    Delete storyboard
// @route   DELETE /api/storyboards/:id
// @access  Private
const deleteStoryboard = async (req, res) => {
  try {
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only author or project owner can delete
    if (storyboard.author.toString() !== req.user._id.toString() && 
        project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this storyboard'
      });
    }

    // Delete associated images
    storyboard.scenes.forEach(scene => {
      if (scene.image && scene.image.filePath) {
        deleteFile(scene.image.filePath);
      }
    });

    await Storyboard.findByIdAndDelete(req.params.id);

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('storyboard-deleted', { storyboardId: storyboard._id });
    }

    res.json({
      success: true,
      message: 'Storyboard deleted successfully'
    });
  } catch (error) {
    console.error('Delete storyboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete storyboard',
      error: error.message
    });
  }
};

// @desc    Add scene to storyboard
// @route   POST /api/storyboards/:id/scenes
// @access  Private
const addScene = async (req, res) => {
  try {
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!storyboard.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this storyboard'
      });
    }

    const scene = storyboard.addScene(req.body);
    await storyboard.save();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('scene-added', {
        storyboardId: storyboard._id,
        scene
      });
    }

    res.json({
      success: true,
      message: 'Scene added successfully',
      data: { scene }
    });
  } catch (error) {
    console.error('Add scene error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add scene',
      error: error.message
    });
  }
};

// @desc    Update scene
// @route   PUT /api/storyboards/:id/scenes/:sceneNumber
// @access  Private
const updateScene = async (req, res) => {
  try {
    const { sceneNumber } = req.params;
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!storyboard.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this storyboard'
      });
    }

    const scene = storyboard.updateScene(parseInt(sceneNumber), req.body);
    if (!scene) {
      return res.status(404).json({
        success: false,
        message: 'Scene not found'
      });
    }

    await storyboard.save();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('scene-updated', {
        storyboardId: storyboard._id,
        scene
      });
    }

    res.json({
      success: true,
      message: 'Scene updated successfully',
      data: { scene }
    });
  } catch (error) {
    console.error('Update scene error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update scene',
      error: error.message
    });
  }
};

// @desc    Upload scene image
// @route   POST /api/storyboards/:id/scenes/:sceneNumber/image
// @access  Private
const uploadSceneImage = async (req, res) => {
  try {
    const { sceneNumber } = req.params;
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image uploaded'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!storyboard.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this storyboard'
      });
    }

    const scene = storyboard.scenes.find(s => s.number === parseInt(sceneNumber));
    if (!scene) {
      return res.status(404).json({
        success: false,
        message: 'Scene not found'
      });
    }

    // Delete old image if exists
    if (scene.image && scene.image.filePath) {
      deleteFile(scene.image.filePath);
    }

    // Update scene with new image
    scene.image = {
      fileName: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      dimensions: {
        width: req.body.width || 0,
        height: req.body.height || 0
      }
    };

    await storyboard.save();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('scene-image-uploaded', {
        storyboardId: storyboard._id,
        scene
      });
    }

    res.json({
      success: true,
      message: 'Scene image uploaded successfully',
      data: { scene }
    });
  } catch (error) {
    console.error('Upload scene image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload scene image',
      error: error.message
    });
  }
};

// @desc    Reorder scenes
// @route   PUT /api/storyboards/:id/reorder
// @access  Private
const reorderScenes = async (req, res) => {
  try {
    const { sceneNumbers } = req.body;
    const storyboard = await Storyboard.findById(req.params.id);
    
    if (!storyboard) {
      return res.status(404).json({
        success: false,
        message: 'Storyboard not found'
      });
    }

    // Check if user has access to the project
    const project = await Project.findById(storyboard.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user can edit
    if (!storyboard.canUserEdit(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this storyboard'
      });
    }

    const reorderedScenes = storyboard.reorderScenes(sceneNumbers);
    await storyboard.save();

    // Emit real-time update
    if (req.io) {
      req.io.to(`project-${storyboard.project}`).emit('scenes-reordered', {
        storyboardId: storyboard._id,
        scenes: reorderedScenes
      });
    }

    res.json({
      success: true,
      message: 'Scenes reordered successfully',
      data: { scenes: reorderedScenes }
    });
  } catch (error) {
    console.error('Reorder scenes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder scenes',
      error: error.message
    });
  }
};

// @desc    Get storyboard statistics
// @route   GET /api/storyboards/stats/:projectId
// @access  Private
const getStoryboardStats = async (req, res) => {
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
    const totalCount = await Storyboard.countDocuments({ project: projectId });
    
    const statusStats = await Storyboard.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const styleStats = await Storyboard.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$settings.style', count: { $sum: 1 } } }
    ]);

    // Calculate total scenes and completion
    const sceneStats = await Storyboard.aggregate([
      { $match: { project: project._id } },
      { $group: { 
        _id: null, 
        totalScenes: { $sum: '$metadata.totalScenes' },
        completedScenes: { $sum: '$metadata.completedScenes' },
        totalDuration: { $sum: '$metadata.totalDuration' }
      } }
    ]);

    const stats = {
      totalCount,
      statusBreakdown: statusStats,
      styleBreakdown: styleStats,
      scenes: sceneStats[0] || { totalScenes: 0, completedScenes: 0, totalDuration: 0 }
    };

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get storyboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get storyboard statistics',
      error: error.message
    });
  }
};

module.exports = {
  getStoryboardsByProject,
  getStoryboardById,
  createStoryboard,
  updateStoryboard,
  deleteStoryboard,
  addScene,
  updateScene,
  uploadSceneImage,
  reorderScenes,
  getStoryboardStats
};