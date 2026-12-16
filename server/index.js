import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { errorHandler } from './middleware/errorHandler.js';
import adminRouter from './routes/admin.js';
import authRouter, { legacyAuthHandlers } from './routes/auth.js';
import cartRouter from './routes/cart.js';
import customersRouter from './routes/customers.js';
import ordersRouter from './routes/orders.js';
import productsRouter from './routes/products.js';
import { asyncHandler } from './utils/http.js';

const PORT = Number(process.env.PORT) || 3000;

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (_req, res) => {
    res.json({ message: 'E-Commerce API is running.' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/customers', customersRouter);

  app.post('/signup', asyncHandler(legacyAuthHandlers.register));
  app.post('/login', asyncHandler(legacyAuthHandlers.login));

  app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use(errorHandler);
  return app;
}

export async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  const jwtSecret = process.env.JWT_SECRET;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required.');
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters.');
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error);
  });
  mongoose.connection.on('disconnected', () => {
    console.error('MongoDB disconnected.');
  });

  const server = createApp().listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
  return server;
}

const isMainModule =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((error) => {
    console.error('Unable to start the server:', error);
    process.exitCode = 1;
  });
}
