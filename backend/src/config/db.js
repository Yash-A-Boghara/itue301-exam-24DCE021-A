const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Give up after 5 seconds instead of waiting 30 seconds
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    throw new Error(
      `Cannot connect to MongoDB (${err.message}). ` +
        'Check that MongoDB is running and MONGO_URI in backend/.env is correct.'
    );
  }
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
};

module.exports = connectDB;
