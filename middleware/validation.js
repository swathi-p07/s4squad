const Joi = require('joi');

// Validation middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      const message = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: message
      });
    }
    
    next();
  };
};

// User validation schemas
const userSchemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('creator', 'collaborator').default('creator')
  }),
  
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),
  
  updateProfile: Joi.object({
    name: Joi.string().min(2).max(50),
    bio: Joi.string().max(500),
    preferences: Joi.object({
      notifications: Joi.object({
        email: Joi.boolean(),
        push: Joi.boolean()
      }),
      theme: Joi.string().valid('light', 'dark', 'auto')
    })
  })
};

// Project validation schemas
const projectSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(1000),
    category: Joi.string().valid('film', 'documentary', 'commercial', 'music-video', 'other').default('film'),
    tags: Joi.array().items(Joi.string().max(50)),
    budget: Joi.object({
      estimated: Joi.number().min(0),
      currency: Joi.string().length(3).default('USD')
    }),
    timeline: Joi.object({
      startDate: Joi.date(),
      endDate: Joi.date().min(Joi.ref('startDate'))
    })
  }),
  
  update: Joi.object({
    title: Joi.string().min(1).max(100),
    description: Joi.string().max(1000),
    status: Joi.string().valid('planning', 'pre-production', 'production', 'post-production', 'completed', 'on-hold'),
    progress: Joi.number().min(0).max(100),
    tags: Joi.array().items(Joi.string().max(50)),
    budget: Joi.object({
      estimated: Joi.number().min(0),
      actual: Joi.number().min(0),
      currency: Joi.string().length(3)
    })
  })
};

// Research validation schemas
const researchSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(2000),
    type: Joi.string().valid('pdf', 'document', 'url', 'note', 'image', 'video', 'audio', 'other').required(),
    category: Joi.string().valid('reference', 'inspiration', 'technical', 'legal', 'financial', 'location', 'character', 'other').default('reference'),
    tags: Joi.array().items(Joi.string().max(50)),
    content: Joi.object({
      text: Joi.string(),
      url: Joi.string().uri()
    }),
    priority: Joi.string().valid('low', 'medium', 'high', 'critical').default('medium')
  })
};

// Transcript validation schemas
const transcriptSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000),
    language: Joi.string().length(2).default('en'),
    tags: Joi.array().items(Joi.string().max(50))
  }),
  
  update: Joi.object({
    title: Joi.string().min(1).max(200),
    description: Joi.string().max(1000),
    transcript: Joi.object({
      text: Joi.string(),
      segments: Joi.array().items(Joi.object({
        startTime: Joi.number().min(0),
        endTime: Joi.number().min(0),
        text: Joi.string(),
        speaker: Joi.string(),
        confidence: Joi.number().min(0).max(1)
      })),
      speakers: Joi.array().items(Joi.object({
        id: Joi.string(),
        name: Joi.string(),
        color: Joi.string()
      }))
    })
  })
};

// Script validation schemas
const scriptSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000),
    content: Joi.object({
      text: Joi.string(),
      format: Joi.string().valid('fountain', 'final-draft', 'celtx', 'plain-text').default('fountain')
    }),
    tags: Joi.array().items(Joi.string().max(50))
  }),
  
  update: Joi.object({
    title: Joi.string().min(1).max(200),
    description: Joi.string().max(1000),
    content: Joi.object({
      text: Joi.string(),
      format: Joi.string().valid('fountain', 'final-draft', 'celtx', 'plain-text')
    }),
    status: Joi.string().valid('draft', 'review', 'revision', 'approved', 'production-ready')
  })
};

// Storyboard validation schemas
const storyboardSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000),
    settings: Joi.object({
      aspectRatio: Joi.string().valid('16:9', '4:3', '1:1', '21:9', 'custom'),
      customAspectRatio: Joi.object({
        width: Joi.number().min(1),
        height: Joi.number().min(1)
      }),
      frameRate: Joi.number().min(1).max(120),
      style: Joi.string().valid('realistic', 'sketch', 'digital', 'hand-drawn', '3d')
    }),
    tags: Joi.array().items(Joi.string().max(50))
  }),
  
  addScene: Joi.object({
    title: Joi.string().max(100),
    description: Joi.string().max(500),
    notes: Joi.string().max(1000),
    cameraAngle: Joi.string().valid('wide', 'medium', 'close-up', 'extreme-close-up', 'bird-eye', 'low-angle', 'high-angle', 'dutch-angle'),
    movement: Joi.string().valid('static', 'pan', 'tilt', 'zoom', 'dolly', 'tracking', 'handheld'),
    duration: Joi.number().min(0),
    characters: Joi.array().items(Joi.string()),
    props: Joi.array().items(Joi.string()),
    location: Joi.string().max(100),
    timeOfDay: Joi.string().max(50),
    mood: Joi.string().max(50),
    colorPalette: Joi.array().items(Joi.string())
  })
};

// Comment validation schemas
const commentSchemas = {
  create: Joi.object({
    content: Joi.string().min(1).max(2000).required(),
    target: Joi.object({
      type: Joi.string().valid('project', 'research', 'transcript', 'script', 'storyboard', 'scene', 'task').required(),
      id: Joi.string().required()
    }),
    parentComment: Joi.string(),
    visibility: Joi.string().valid('public', 'team', 'private').default('team')
  }),
  
  update: Joi.object({
    content: Joi.string().min(1).max(2000).required()
  })
};

// Task validation schemas
const taskSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000),
    target: Joi.object({
      type: Joi.string().valid('project', 'research', 'transcript', 'script', 'storyboard', 'scene').required(),
      id: Joi.string().required()
    }),
    assignee: Joi.string().required(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
    category: Joi.string().valid('research', 'writing', 'editing', 'review', 'upload', 'organization', 'other').default('other'),
    dueDate: Joi.date().min('now'),
    estimatedHours: Joi.number().min(0),
    tags: Joi.array().items(Joi.string().max(50))
  }),
  
  update: Joi.object({
    title: Joi.string().min(1).max(200),
    description: Joi.string().max(1000),
    status: Joi.string().valid('todo', 'in-progress', 'review', 'completed', 'cancelled'),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent'),
    dueDate: Joi.date(),
    estimatedHours: Joi.number().min(0),
    actualHours: Joi.number().min(0),
    progress: Joi.number().min(0).max(100)
  })
};

module.exports = {
  validate,
  userSchemas,
  projectSchemas,
  researchSchemas,
  transcriptSchemas,
  scriptSchemas,
  storyboardSchemas,
  commentSchemas,
  taskSchemas
};