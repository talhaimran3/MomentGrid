import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.routes.js';
import authRouter from './routes/auth.routes.js';
import youtubeRouter from './routes/youtube.routes.js';
import connectionsRouter from './routes/connections.routes.js';
import { requireAuth } from './middleware/require-auth.js';
import { createWorkspaceHandler } from '../../github-workspace/routes.js';

export function createApp() {
  const app = express();
  app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/youtube', youtubeRouter);
  app.use('/api', connectionsRouter);
  app.post('/api/github/workspace', requireAuth, createWorkspaceHandler());

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
}
