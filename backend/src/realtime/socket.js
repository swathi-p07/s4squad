const { Server } = require('socket.io');

let ioInstance = null;

function initSocket(httpServer, { corsOrigin = '*' } = {}) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (corsOrigin || '*').split(',').map(s => s.trim()),
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    // Join/leave project rooms
    socket.on('joinProject', (projectId) => {
      if (projectId) socket.join(`project:${projectId}`);
    });
    socket.on('leaveProject', (projectId) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });
  });

  return ioInstance;
}

function getIO() {
  if (!ioInstance) throw new Error('Socket.io not initialized');
  return ioInstance;
}

function emitToProject(projectId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`project:${projectId}`).emit(event, payload);
}

module.exports = { initSocket, getIO, emitToProject };
