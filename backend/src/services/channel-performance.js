import { google } from 'googleapis';
import { decryptRefreshToken, getGoogleOAuthClient } from '../integrations/youtube/oauth.js';

const readonly = 'https://www.googleapis.com/auth/youtube.readonly';
const analyticsScope = 'https://www.googleapis.com/auth/yt-analytics.readonly';
const options = { retry: false, timeout: 15000 };
const count = value => typeof value === 'string' && /^\d+$/.test(value) ? value : null;

async function clients(connection) {
  const auth = getGoogleOAuthClient();
  auth.setCredentials({ refresh_token: decryptRefreshToken(connection.encryptedRefreshToken) });
  return { youtube: google.youtube({ version: 'v3', auth }), analytics: google.youtubeAnalytics({ version: 'v2', auth }) };
}
export async function channelPerformance(connection, makeClients = clients) {
  const scopes = connection?.scopes?.split(/\s+/) || [];
  if (!scopes.includes(readonly)) return null;
  const { youtube, analytics } = await makeClients(connection);
  const response = await youtube.channels.list({ part: ['snippet', 'statistics'], mine: true, maxResults: 50 }, options);
  const channel = response.data.items?.find(item => item.id === connection.channelId);
  if (!channel) throw new Error('Connected channel not verified.');
  const result = {
    id: channel.id, title: channel.snippet?.title, views: count(channel.statistics?.viewCount),
    subscribers: channel.statistics?.hiddenSubscriberCount ? null : count(channel.statistics?.subscriberCount),
    videos: count(channel.statistics?.videoCount), checkedAt: new Date().toISOString(),
    analyticsAuthorized: scopes.includes(analyticsScope), report: null, videoReport: null
  };
  if (result.analyticsAuthorized) {
    const end = new Date(Date.now() - 86400000);
    const start = new Date(end.getTime() - 29 * 86400000);
    const from = start.toISOString().slice(0, 10);
    const to = end.toISOString().slice(0, 10);
    try {
      const report = await analytics.reports.query({ ids: 'channel==' + channel.id, startDate: from, endDate: to, metrics: 'views,estimatedMinutesWatched,averageViewDuration', dimensions: 'day', sort: 'day' }, options);
      result.report = { from, to, columns: report.data.columnHeaders || [], rows: report.data.rows || [] };
    } catch { result.reportError = 'Detailed Analytics unavailable. Enable the YouTube Analytics API or reconnect with read-only permission.'; }
    try {
      const videos = await analytics.reports.query({
        ids:'channel==' + channel.id,startDate:from,endDate:to,
        metrics:'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage',
        dimensions:'video',sort:'-views',maxResults:50
      }, options);
      const rows = videos.data.rows || [];
      const ids = rows.map(row=>row[0]).filter(id=>typeof id==='string' && /^[A-Za-z0-9_-]{11}$/.test(id));
      const details = ids.length ? await youtube.videos.list({part:['snippet'],id:ids},options) : {data:{items:[]}};
      const owned = new Map((details.data.items || []).filter(item=>item.snippet?.channelId===channel.id).map(item=>[item.id,item.snippet.title]));
      result.videoReport = rows.filter(row=>owned.has(row[0])).map(([id,views,minutes,averageSeconds,averagePercentage])=>({
        id,title:owned.get(id),views,minutes,averageSeconds,averagePercentage
      }));
    } catch {
      result.videoReportError = 'Per-video Analytics unavailable for this channel or date range.';
    }
  }
  return result;
}
