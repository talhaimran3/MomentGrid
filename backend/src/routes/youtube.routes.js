import { Router } from 'express';
import prisma from '../config/prisma.js';
import { requireAuth } from '../middleware/require-auth.js';
import { getChannelUploadCount } from '../integrations/youtube/channel-uploads.js';
import {
  decryptRefreshToken,
  getGoogleOAuthClient
} from '../integrations/youtube/oauth.js';

const router = Router();

router.get('/connection', requireAuth, async (req, res) => {
  res.set('Cache-Control', 'no-store');

  try {
    const connection = await prisma.youtubeConnection.findUnique({
      where: { id: 'owner' }
    });

    if (!connection) {
      return res.json({ connected: false });
    }

    return res.json({
      connected: true,
      googleEmail: connection.googleEmail,
      channelId: connection.channelId,
      channelTitle: connection.channelTitle,
      connectedAt: connection.connectedAt
    });
  } catch {
    return res.status(503).json({ error: 'YouTube connection status is unavailable.' });
  }
});

router.get('/upload-count', requireAuth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const connection = await prisma.youtubeConnection.findUnique({ where: { id: 'owner' } });
    if (!connection) return res.status(404).json({ error: 'No YouTube channel is connected.' });
    return res.json(await getChannelUploadCount(connection));
  } catch {
    return res.status(502).json({ error: 'YouTube upload count unavailable. Check the channel connection or try again later.' });
  }
});

router.post('/disconnect', requireAuth, async (req, res) => {
  const origin = req.get('origin');
  if (origin) {
    const allowedOrigin = new URL(
      process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
    ).origin;

    if (origin !== allowedOrigin) {
      return res.status(403).json({ error: 'Request origin is not allowed.' });
    }
  }

  try {
    const connection = await prisma.youtubeConnection.findUnique({
      where: { id: 'owner' }
    });

    if (!connection) {
      return res.json({ connected: false });
    }

    const refreshToken = decryptRefreshToken(connection.encryptedRefreshToken);
    const oauthClient = getGoogleOAuthClient();
    await oauthClient.revokeToken(refreshToken);

    await prisma.youtubeConnection.delete({
      where: { id: 'owner' }
    });

    return res.json({ connected: false });
  } catch {
    return res.status(502).json({
      error: 'YouTube access could not be revoked. The saved connection was retained.'
    });
  }
});

export default router;
