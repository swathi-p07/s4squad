## AI-Powered Pre-Production Studio Backend (2025)

Express.js + MongoDB backend for filmmakers and documentary creators.

### Tech Stack
- Node.js, Express.js
- MongoDB with Mongoose
- JWT Authentication (bcrypt)
- Multer for file uploads
- CORS, dotenv, Joi validation, Morgan logging
- Socket.io for realtime updates

### Setup
1. Copy `.env.example` to `.env` and update values.
2. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Run server (dev):
   ```bash
   npm run dev
   ```
4. Production:
   ```bash
   npm start
   ```

### API Root
GET `/api` → `{ "message": "AI-Powered Pre-Production Studio © 2025 - Created by Swathi and Group" }`

### Auth
- POST `/api/auth/register`
- POST `/api/auth/login`

### Users
- GET `/api/users/:id`
- PUT `/api/users/:id`

### Projects
- POST `/api/projects`
- GET `/api/projects`
- GET `/api/projects/:id`
- PUT `/api/projects/:id`
- DELETE `/api/projects/:id`

### Research
- POST `/api/research/upload` (form-data: file)
- GET `/api/research/:projectId`
- DELETE `/api/research/:id`

### Transcripts
- POST `/api/transcripts/upload` (form-data: file)
- GET `/api/transcripts/:projectId`
- PUT `/api/transcripts/:id`

### Scripts
- POST `/api/scripts`
- GET `/api/scripts/:projectId`
- PUT `/api/scripts/:id`
- DELETE `/api/scripts/:id`
- POST `/api/scripts/ai-suggest`

### Storyboards
- POST `/api/storyboards` (form-data: image)
- GET `/api/storyboards/:projectId`
- PUT `/api/storyboards/:id`
- DELETE `/api/storyboards/:id`

### Comments
- POST `/api/comments`
- GET `/api/comments/:projectId`
- DELETE `/api/comments/:id`

### Tasks
- POST `/api/tasks`
- GET `/api/tasks/:projectId`
- PUT `/api/tasks/:id`
- DELETE `/api/tasks/:id`

### Notes
- Upload directories: `uploads/research`, `uploads/transcripts`, `uploads/storyboards`
- Secure your `JWT_SECRET` and MongoDB credentials.
