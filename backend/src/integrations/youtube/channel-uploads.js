import { google } from 'googleapis';
import { decryptRefreshToken, getGoogleOAuthClient } from './oauth.js';

async function youtubeClient(connection) {
  const auth = getGoogleOAuthClient();
  auth.setCredentials({ refresh_token: decryptRefreshToken(connection.encryptedRefreshToken) });
  await auth.getAccessToken();
  return google.youtube({ version: 'v3', auth });
}

// The public channel statistics count excludes private/unlisted videos.
// Read the total returned by the authenticated channel's uploads playlist instead.
export async function getChannelUploadCount(connection, makeYoutube = youtubeClient) {
  const youtube = await makeYoutube(connection);
  const channels = await youtube.channels.list({
    part: ['contentDetails'], mine: true, maxResults: 50,
    fields: 'items(id,contentDetails(relatedPlaylists(uploads)))'
  }, { timeout: 15000, retry: false });
  const channel = channels.data.items?.find(item => item.id === connection.channelId);
  const playlistId = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!playlistId) throw new Error('Connected channel uploads playlist could not be verified.');
  const result = await youtube.playlistItems.list({
    part: ['contentDetails'], playlistId, maxResults: 1,
    fields: 'pageInfo(totalResults)'
  }, { timeout: 15000, retry: false });
  const count = result.data.pageInfo?.totalResults;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('YouTube did not return an upload count.');
  return { channelId: connection.channelId, count, checkedAt: new Date().toISOString() };
}
