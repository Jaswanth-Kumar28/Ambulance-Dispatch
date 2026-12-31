// Vercel entry point: serves the Express API as a serverless function.
// server.js only connects to MongoDB when run directly, so connect here.
const app = require('../backend/server');
const mongoose = require('../backend/node_modules/mongoose');

let connection;

const connect = () => {
  if (!connection) {
    const uri = (process.env.MONGO_URI || process.env.MONGODB_URI || '')
      .trim()
      .replace(/^["']|["']$/g, '');
    connection = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }).catch((error) => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
};

module.exports = async (req, res) => {
  try {
    await connect();
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'Database unavailable' }));
  }
  return app(req, res);
};
