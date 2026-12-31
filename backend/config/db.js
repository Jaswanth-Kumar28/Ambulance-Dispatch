// Owner: Jaydeep (252U1R9047) - MongoDB Atlas connection setup

const mongoose = require('mongoose');

// Connect to MongoDB Atlas using the URI stored in .env
const connectDB = async () => {
  const rawUri = process.env.MONGO_URI || process.env.MONGODB_URI || '';
  const mongoUri = rawUri.trim().replace(/^["']|["']$/g, '');

  if (!mongoUri) {
    const mongoKeys = Object.keys(process.env).filter((k) => /mongo/i.test(k));
    console.error(
      'Error: MONGO_URI is missing. Set MONGO_URI in backend/.env (local) or in your host Environment Variables (Render).'
    );
    if (mongoKeys.length > 0) {
      console.error(`Found related environment variable key(s): ${mongoKeys.join(', ')}`);
    }
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

