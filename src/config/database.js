const mongoose = require('mongoose');

/**
 * Connecta a MongoDB
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB connectat: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ Error connectant a MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
