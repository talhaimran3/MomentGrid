import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.routes.js';
import connectionsRouter from './routes/connections.routes.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());
  app.use('/api', healthRouter);
  app.use('/api', connectionsRouter);

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
}
