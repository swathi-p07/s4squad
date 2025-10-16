const mongoose = require('mongoose');

const storyboardSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Storyboard title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  scenes: [{
    number: {
      type: Number,
      required: true
    },
    title: String,
    description: String,
    image: {
      fileName: String,
      filePath: String,
      fileSize: Number,
      mimeType: String,
      dimensions: {
        width: Number,
        height: Number
      }
    },
    notes: String,
    cameraAngle: {
      type: String,
      enum: ['wide', 'medium', 'close-up', 'extreme-close-up', 'bird-eye', 'low-angle', 'high-angle', 'dutch-angle']
    },
    movement: {
      type: String,
      enum: ['static', 'pan', 'tilt', 'zoom', 'dolly', 'tracking', 'handheld']
    },
    duration: Number, // in seconds
    characters: [String],
    props: [String],
    location: String,
    timeOfDay: String,
    mood: String,
    colorPalette: [String],
    isCompleted: {
      type: Boolean,
      default: false
    }
  }],
  status: {
    type: String,
    enum: ['draft', 'in-progress', 'review', 'approved', 'production-ready'],
    default: 'draft'
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['artist', 'director', 'editor', 'reviewer'],
      default: 'artist'
    },
    permissions: {
      canEdit: { type: Boolean, default: true },
      canComment: { type: Boolean, default: true },
      canApprove: { type: Boolean, default: false }
    }
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    totalScenes: { type: Number, default: 0 },
    completedScenes: { type: Number, default: 0 },
    totalDuration: Number, // in seconds
    lastModified: { type: Date, default: Date.now }
  },
  settings: {
    aspectRatio: {
      type: String,
      enum: ['16:9', '4:3', '1:1', '21:9', 'custom'],
      default: '16:9'
    },
    customAspectRatio: {
      width: Number,
      height: Number
    },
    frameRate: {
      type: Number,
      default: 24
    },
    style: {
      type: String,
      enum: ['realistic', 'sketch', 'digital', 'hand-drawn', '3d'],
      default: 'realistic'
    }
  }
}, {
  timestamps: true
});

// Index for better query performance
storyboardSchema.index({ project: 1, status: 1 });
storyboardSchema.index({ author: 1 });
storyboardSchema.index({ 'collaborators.user': 1 });

// Virtual for completion percentage
storyboardSchema.virtual('completionPercentage').get(function() {
  if (this.metadata.totalScenes === 0) return 0;
  return Math.round((this.metadata.completedScenes / this.metadata.totalScenes) * 100);
});

// Virtual for estimated duration in minutes
storyboardSchema.virtual('durationMinutes').get(function() {
  return this.metadata.totalDuration ? Math.round(this.metadata.totalDuration / 60 * 100) / 100 : 0;
});

// Method to add scene
storyboardSchema.methods.addScene = function(sceneData) {
  const scene = {
    number: sceneData.number || this.scenes.length + 1,
    title: sceneData.title || `Scene ${this.scenes.length + 1}`,
    description: sceneData.description || '',
    notes: sceneData.notes || '',
    cameraAngle: sceneData.cameraAngle,
    movement: sceneData.movement,
    duration: sceneData.duration || 0,
    characters: sceneData.characters || [],
    props: sceneData.props || [],
    location: sceneData.location || '',
    timeOfDay: sceneData.timeOfDay || '',
    mood: sceneData.mood || '',
    colorPalette: sceneData.colorPalette || [],
    isCompleted: false
  };
  
  this.scenes.push(scene);
  this.updateMetadata();
  return scene;
};

// Method to update scene
storyboardSchema.methods.updateScene = function(sceneNumber, updateData) {
  const scene = this.scenes.find(s => s.number === sceneNumber);
  if (!scene) return null;
  
  Object.assign(scene, updateData);
  this.updateMetadata();
  return scene;
};

// Method to reorder scenes
storyboardSchema.methods.reorderScenes = function(sceneNumbers) {
  const reorderedScenes = [];
  
  sceneNumbers.forEach((number, index) => {
    const scene = this.scenes.find(s => s.number === number);
    if (scene) {
      scene.number = index + 1;
      reorderedScenes.push(scene);
    }
  });
  
  this.scenes = reorderedScenes;
  this.updateMetadata();
  return this.scenes;
};

// Method to update metadata
storyboardSchema.methods.updateMetadata = function() {
  this.metadata.totalScenes = this.scenes.length;
  this.metadata.completedScenes = this.scenes.filter(scene => scene.isCompleted).length;
  
  this.metadata.totalDuration = this.scenes.reduce((total, scene) => {
    return total + (scene.duration || 0);
  }, 0);
  
  this.metadata.lastModified = new Date();
};

// Method to check if user can edit
storyboardSchema.methods.canUserEdit = function(userId) {
  if (this.author.toString() === userId.toString()) return true;
  
  const collaborator = this.collaborators.find(c => c.user.toString() === userId.toString());
  return collaborator && collaborator.permissions.canEdit;
};

module.exports = mongoose.model('Storyboard', storyboardSchema);