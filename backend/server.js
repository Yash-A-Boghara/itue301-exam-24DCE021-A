require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Database connection is attempted after the server starts
if (process.env.MONGO_URI) {
  connectDB().catch((err) => console.error('MongoDB error:', err.message));
} else {
  console.warn('MONGO_URI not set - copy .env.example to .env');
}
