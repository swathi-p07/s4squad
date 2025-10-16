require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const { initSocket } = require('./realtime/socket');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn('[warn] MONGODB_URI not set. Server will start without a DB connection.');
    } else {
      await connectDB(process.env.MONGODB_URI);
    }
  } catch (err) {
    console.error('[db] Connection failed:', err.message);
  }

  const server = http.createServer(app);
  initSocket(server, { corsOrigin: process.env.CORS_ORIGIN || '*' });

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('UnhandledRejection:', reason);
  });
})();
