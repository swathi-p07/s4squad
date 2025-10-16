# AI-Powered Pre-Production Studio Backend (2025)

A comprehensive backend API for the AI-Powered Pre-Production Studio - a unified dashboard platform that supports filmmakers and documentary creators in managing their pre-production process.

## 🚀 Features

### Core Modules
- **User Management**: JWT-based authentication, role-based access control
- **Project Management**: Full CRUD operations with team collaboration
- **Research Module**: File uploads, categorization, and AI analysis
- **Transcripts Module**: Audio/video transcription with AI integration
- **Scripts Module**: Script management with AI suggestions
- **Storyboards Module**: Scene management with image uploads
- **Comments System**: Real-time commenting with reactions
- **Task Management**: Project tasks with subtasks and assignments

### Technical Features
- **Real-time Updates**: Socket.io integration for live collaboration
- **File Uploads**: Secure file handling with Multer
- **AI Integration**: Mock AI services for transcription and suggestions
- **Security**: JWT authentication, CORS, rate limiting, input validation
- **Database**: MongoDB with Mongoose ODM
- **Error Handling**: Comprehensive error handling and logging

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (jsonwebtoken)
- **File Uploads**: Multer
- **Real-time**: Socket.io
- **Validation**: Joi
- **Security**: Helmet, bcryptjs
- **Logging**: Morgan

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-pre-production-studio-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/ai-pre-production-studio
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:3000
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system.

5. **Run the application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication
All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password
- `DELETE /api/auth/deactivate` - Deactivate account

#### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Admin only)
- `POST /api/users/:id/avatar` - Upload user avatar
- `GET /api/users/:id/stats` - Get user statistics

#### Projects
- `GET /api/projects` - Get all projects
- `GET /api/projects/:id` - Get project by ID
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/team` - Add team member
- `DELETE /api/projects/:id/team/:memberId` - Remove team member
- `GET /api/projects/:id/stats` - Get project statistics

#### Research
- `GET /api/research/:projectId` - Get research by project
- `GET /api/research/item/:id` - Get research by ID
- `POST /api/research` - Create research item
- `POST /api/research/upload` - Upload research file
- `PUT /api/research/:id` - Update research item
- `DELETE /api/research/:id` - Delete research item
- `GET /api/research/stats/:projectId` - Get research statistics

#### Transcripts
- `GET /api/transcripts/:projectId` - Get transcripts by project
- `GET /api/transcripts/item/:id` - Get transcript by ID
- `POST /api/transcripts/upload` - Upload audio/video file
- `PUT /api/transcripts/:id` - Update transcript
- `DELETE /api/transcripts/:id` - Delete transcript
- `POST /api/transcripts/:id/speakers` - Add speaker
- `GET /api/transcripts/stats/:projectId` - Get transcript statistics

#### Scripts
- `GET /api/scripts/:projectId` - Get scripts by project
- `GET /api/scripts/item/:id` - Get script by ID
- `POST /api/scripts` - Create script
- `PUT /api/scripts/:id` - Update script
- `DELETE /api/scripts/:id` - Delete script
- `POST /api/scripts/:id/collaborators` - Add collaborator
- `POST /api/scripts/ai-suggest` - Get AI suggestions
- `PUT /api/scripts/:id/suggestions/:suggestionId/accept` - Accept AI suggestion
- `GET /api/scripts/stats/:projectId` - Get script statistics

#### Storyboards
- `GET /api/storyboards/:projectId` - Get storyboards by project
- `GET /api/storyboards/item/:id` - Get storyboard by ID
- `POST /api/storyboards` - Create storyboard
- `PUT /api/storyboards/:id` - Update storyboard
- `DELETE /api/storyboards/:id` - Delete storyboard
- `POST /api/storyboards/:id/scenes` - Add scene
- `PUT /api/storyboards/:id/scenes/:sceneNumber` - Update scene
- `POST /api/storyboards/:id/scenes/:sceneNumber/image` - Upload scene image
- `PUT /api/storyboards/:id/reorder` - Reorder scenes
- `GET /api/storyboards/stats/:projectId` - Get storyboard statistics

#### Comments
- `GET /api/comments/:targetType/:targetId` - Get comments for target
- `GET /api/comments/item/:id` - Get comment by ID
- `POST /api/comments` - Create comment
- `PUT /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment
- `POST /api/comments/:id/reactions` - Add reaction
- `DELETE /api/comments/:id/reactions` - Remove reaction
- `GET /api/comments/stats/:projectId` - Get comment statistics

#### Tasks
- `GET /api/tasks/:projectId` - Get tasks by project
- `GET /api/tasks/item/:id` - Get task by ID
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `PUT /api/tasks/:id/status` - Update task status
- `POST /api/tasks/:id/subtasks` - Add subtask
- `PUT /api/tasks/:id/subtasks/:subtaskIndex/complete` - Complete subtask
- `POST /api/tasks/:id/comments` - Add comment to task
- `GET /api/tasks/overdue/:userId?` - Get overdue tasks
- `GET /api/tasks/due-soon/:userId?` - Get tasks due soon
- `GET /api/tasks/stats/:projectId` - Get task statistics

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/ai-pre-production-studio |
| `JWT_SECRET` | JWT secret key | - |
| `JWT_EXPIRE` | JWT expiration time | 7d |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `MAX_FILE_SIZE` | Maximum file upload size | 10485760 (10MB) |
| `UPLOAD_PATH` | File upload directory | ./uploads |

### File Upload Configuration

The application supports file uploads for:
- **Research**: PDFs, documents, images, videos, audio files
- **Transcripts**: Audio and video files
- **Storyboards**: Image files
- **User Avatars**: Image files

Files are stored in organized directories:
```
uploads/
├── research/
├── transcripts/
├── storyboards/
├── avatars/
└── temp/
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for password security
- **CORS Protection**: Configurable cross-origin resource sharing
- **Rate Limiting**: Request rate limiting to prevent abuse
- **Input Validation**: Joi validation for all inputs
- **Helmet**: Security headers
- **File Type Validation**: Restricted file upload types
- **Role-based Access Control**: Different permission levels

## 🚀 Real-time Features

The application uses Socket.io for real-time updates:

### Events Emitted
- `project-created`, `project-updated`, `project-deleted`
- `research-created`, `research-updated`, `research-deleted`
- `transcript-created`, `transcript-updated`, `transcript-deleted`
- `script-created`, `script-updated`, `script-deleted`
- `storyboard-created`, `storyboard-updated`, `storyboard-deleted`
- `comment-created`, `comment-updated`, `comment-deleted`
- `task-created`, `task-updated`, `task-deleted`

### Socket Rooms
- `project-{projectId}`: Users working on a specific project

## 🤖 AI Integration

The application includes mock AI services that can be replaced with actual AI providers:

### Mock Services
- **Transcription Service**: Converts audio/video to text
- **AI Suggestions**: Provides suggestions for scripts
- **Content Analysis**: Analyzes research materials

### Integration Points
- Replace `mockTranscriptionService` in `controllers/transcriptController.js`
- Replace `mockAISuggestionService` in `controllers/scriptController.js`
- Add actual AI analysis in research module

## 📊 Database Schema

### Collections
- **users**: User accounts and profiles
- **projects**: Project information and team management
- **research**: Research materials and files
- **transcripts**: Audio/video transcripts
- **scripts**: Script documents and versions
- **storyboards**: Storyboard scenes and images
- **comments**: Comments and reactions
- **tasks**: Project tasks and assignments

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📝 API Response Format

All API responses follow this format:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## 🚀 Deployment

### Production Setup
1. Set `NODE_ENV=production`
2. Configure production MongoDB URI
3. Set secure JWT secret
4. Configure CORS for production frontend URL
5. Set up file storage (consider cloud storage)
6. Configure reverse proxy (nginx)
7. Set up SSL certificates

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 👥 Credits

**AI-Powered Pre-Production Studio © 2025 - Created by Swathi and Group**

---

For more information or support, please contact the development team.