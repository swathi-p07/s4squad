const mongoose = require('mongoose');

async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB_NAME || 'preproduction_studio',
  });
  console.log('[db] Connected');
}

module.exports = { connectDB };
