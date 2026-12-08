require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('MONGO_URI and JWT_SECRET must be set. Copy .env.example to .env');
    process.exit(1);
  }
  await connectDB();
  const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  server.on('error', (err) => {
    console.error(
      err.code === 'EADDRINUSE'
        ? `Port ${PORT} is already in use. Stop the other server or change PORT in .env`
        : `Server error: ${err.message}`
    );
    process.exit(1);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
