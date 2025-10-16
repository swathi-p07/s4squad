const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');

const app = express();

// CORS config: allow specific origins; if none provided, allow all without credentials
const originEnv = process.env.CORS_ORIGIN || '';
const allowAll = originEnv.trim() === '' || originEnv.trim() === '*';
const allowedOrigins = allowAll ? true : originEnv.split(',').map(s => s.trim());
app.use(cors({ origin: allowedOrigins, credentials: !allowAll }));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static files (read-only)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// API root - credit
app.get('/api', (req, res) => {
  return res.json({ message: 'AI-Powered Pre-Production Studio © 2025 - Created by Swathi and Group' });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/research', require('./routes/researchRoutes'));
app.use('/api/transcripts', require('./routes/transcriptRoutes'));
app.use('/api/scripts', require('./routes/scriptRoutes'));
app.use('/api/storyboards', require('./routes/storyboardRoutes'));
app.use('/api/comments', require('./routes/commentRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));

// Error handlers
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
app.use(notFound);
app.use(errorHandler);

module.exports = app;
