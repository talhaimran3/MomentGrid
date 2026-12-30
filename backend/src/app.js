import { createAutomationRouter } from './routes/automation.routes.js';
import express from 'express';
import cors from 'cors';
import { createWorkspaceRouter } from './routes/workspace.routes.js';
import { createPublishingRouter } from './routes/publishing.routes.js';
import { createStudioRouter } from './routes/studio.routes.js';
import healthRouter from './routes/health.routes.js';
import authRouter from './routes/auth.routes.js';
import youtubeRouter from './routes/youtube.routes.js';
import { createAIRouter } from './routes/ai.routes.js';
import connectionsRouter from './routes/connections.routes.js';
import { requireAuth } from './middleware/require-auth.js';
import { createWorkspaceHandler } from '../../github-workspace/routes.js';
import { githubApp } from '../../github-workspace/app-auth.js';
import { createGitHubSession } from '../../github-workspace/user-session.js';
import { getAllowedFrontendOrigins } from './config/frontendOrigins.js';

export function createApp(github = githubApp()) {
  const app = express();
  app.use(cors({
    origin: getAllowedFrontendOrigins(),
    credentials: true
  }));
  app.use(express.json({ limit: '1mb' }));
  // Do not let Express's development error page echo malformed credential JSON.
  app.use((error, req, res, next) => {
    if (!req.path.startsWith('/api/ai/')) return next(error);
    res.set('Cache-Control', 'no-store');
    return res.status(error.status === 413 ? 413 : 400).json({ error: req.path.startsWith('/api/ai/configuration') ? 'Invalid AI configuration request body.' : 'Invalid AI request body.' });
  });
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/youtube', youtubeRouter);
  app.use('/api', connectionsRouter);
  app.use('/api/ai', createAIRouter());
  app.use('/api/workspace', createWorkspaceRouter());
  app.use('/api/automation', createAutomationRouter());
  app.use('/api/studio', createStudioRouter());
  app.use('/api/publishing', createPublishingRouter());
  const githubAuth = createGitHubSession(github);
  app.get('/api/github/auth/session', requireAuth, githubAuth.session);
  app.post('/api/github/auth/login', requireAuth, githubAuth.checkPost, githubAuth.login);
  app.get('/api/github/auth/callback', requireAuth, githubAuth.callback);
  app.post('/api/github/auth/logout', requireAuth, githubAuth.checkPost, githubAuth.logout);
  app.post('/api/github/workspace', requireAuth, githubAuth.checkPost, githubAuth.requireSession, createWorkspaceHandler(process.env, github));

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
}
