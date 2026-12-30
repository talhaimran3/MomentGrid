import 'dotenv/config';
import { createApp } from './app.js';
import { tickDailyProduction } from './services/daily-production.js';
import { runAssistantMonitoring } from './services/assistant-monitor.js';

const port = Number(process.env.PORT || 5000);
const app = createApp();

app.listen(port, () => {
  console.log(`MomentGrid backend listening on port ${port}`);
});

let monitoringRunning = false;
async function monitorWorkspace() {
  if (monitoringRunning) return;
  monitoringRunning = true;
  try { await tickDailyProduction(); await runAssistantMonitoring(); }
  catch { console.error('MomentGrid assistant monitoring pass failed.'); }
  finally { monitoringRunning = false; }
}

void monitorWorkspace();
const monitoringTimer = setInterval(() => { void monitorWorkspace(); }, 60_000);
monitoringTimer.unref();
