const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// Ensure upload directories exist
const ensureUploadDirs = () => {
  const dirs = [
    'uploads/research',
    'uploads/transcripts',
    'uploads/scripts',
    'uploads/storyboards',
    'uploads/avatars',
    'uploads/temp'
  ];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

// Initialize upload directories
ensureUploadDirs();

// File filter function
const fileFilter = (allowedTypes) => {
  return (req, file, cb) => {
    const allowedMimes = allowedTypes.map(type => {
      const mimeTypes = {
        'image': ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
        'video': ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm'],
        'audio': ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/aac'],
        'document': ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
        'archive': ['application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed']
      };
      return mimeTypes[type] || [];
    }).flat();

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`), false);
    }
  };
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'uploads/temp';
    
    // Determine upload path based on route
    if (req.route && req.route.path) {
      if (req.route.path.includes('/research')) {
        uploadPath = 'uploads/research';
      } else if (req.route.path.includes('/transcripts')) {
        uploadPath = 'uploads/transcripts';
      } else if (req.route.path.includes('/storyboards')) {
        uploadPath = 'uploads/storyboards';
      } else if (req.route.path.includes('/avatars')) {
        uploadPath = 'uploads/avatars';
      }
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// Multer configuration
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 10 // Maximum 10 files per request
  },
  fileFilter: fileFilter(['image', 'video', 'audio', 'document', 'archive'])
});

// Specific upload configurations for different modules
const uploadConfigs = {
  // Research files (PDFs, documents, images, videos)
  research: multer({
    storage: multer.diskStorage({
      destination: 'uploads/research',
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      }
    }),
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB for research files
      files: 5
    },
    fileFilter: fileFilter(['image', 'video', 'audio', 'document', 'archive'])
  }),

  // Transcript audio/video files
  transcripts: multer({
    storage: multer.diskStorage({
      destination: 'uploads/transcripts',
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      }
    }),
    limits: {
      fileSize: 100 * 1024 * 1024, // 100MB for audio/video files
      files: 1
    },
    fileFilter: fileFilter(['video', 'audio'])
  }),

  // Storyboard images
  storyboards: multer({
    storage: multer.diskStorage({
      destination: 'uploads/storyboards',
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      }
    }),
    limits: {
      fileSize: 20 * 1024 * 1024, // 20MB for images
      files: 10
    },
    fileFilter: fileFilter(['image'])
  }),

  // User avatars
  avatars: multer({
    storage: multer.diskStorage({
      destination: 'uploads/avatars',
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      }
    }),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB for avatars
      files: 1
    },
    fileFilter: fileFilter(['image'])
  })
};

// Middleware to handle file upload errors
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large',
        maxSize: process.env.MAX_FILE_SIZE || '10MB'
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files',
        maxFiles: 10
      });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field name'
      });
    }
  }
  
  if (error.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next(error);
};

// Helper function to delete file
const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
  return false;
};

// Helper function to get file info
const getFileInfo = (file) => {
  return {
    fileName: file.filename,
    originalName: file.originalname,
    filePath: file.path,
    fileSize: file.size,
    mimeType: file.mimetype,
    uploadedAt: new Date()
  };
};

module.exports = {
  upload,
  uploadConfigs,
  handleUploadError,
  deleteFile,
  getFileInfo,
  ensureUploadDirs
};