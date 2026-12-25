require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoute');
const requestRoutes = require('./routes/requestRoute');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

function createApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    return res.status(200).json({
      success: true,
      status: 'OK',
      message: 'Server is running',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/requests', requestRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required; refusing to start');
  }
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required; refusing to start');
  }

  await connectDB(process.env.MONGO_URI);

  const app = createApp();
  const port = Number(process.env.PORT || 5000);

  return app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error(`Startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { createApp, start };
