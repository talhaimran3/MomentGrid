import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let InspectorPanel;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom'
  });
  InspectorPanel = (await server.ssrLoadModule('/src/features/editor/InspectorPanel.jsx')).default;
});
after(async () => { await server?.close(); });

const noop = () => {};
const props = {
  asset: { kind: 'video', name: 'Example.mp4', duration: 10 },
  clip: { id: 'clip-1', start: 1.125, end: 5.25, speed: 1.5, volume: 70, zoom: 1.2, cropX: 35, cropY: 60 },
  design: { ratio: '9:16', fit: 'contain', background: '#10151d', title: '', caption: '', fontSize: 48, textColor: '#ffffff', watermark: '', volume: 80, muted: false },
  mode: 'Ranking Videos',
  resolution: 1080,
  updateClip: noop, patchClip: noop, setDesign: noop, setResolution: noop,
  onExport: noop, onDownload: noop, onTranscribe: noop, onJobSelect: noop, onRefreshJob: noop, onApply: noop, onCancel: noop
};
function render(overrides = {}) {
  return renderToStaticMarkup(createElement(InspectorPanel, { ...props, ...overrides }));
}

test('Inspector renders three scopes with one default expanded property group per scope', () => {
  const html = render();
  assert.match(html, /aria-pressed="true">Clip<\/button>/);
  assert.match(html, /aria-pressed="false">Project<\/button>/);
  assert.match(html, /aria-pressed="false">Export<\/button>/);
  assert.equal((html.match(/aria-expanded="true"/g) || []).length, 3);
  assert.match(html, /aria-expanded="true"[^>]*><span class="studio-property-title">Transform &amp; crop/);
  assert.equal((html.match(/aria-expanded="false"/g) || []).length, 12);
  assert.equal((html.match(/studio-inspector-view" hidden=""/g) || []).length, 2);
  for (const label of ['Timing', 'Transform &amp; crop', 'Clip audio', 'Name &amp; captions', 'Canvas', 'Titles &amp; captions', 'Text appearance', 'Transcript captions', 'Project audio', 'Branding', 'Export video', 'Processing &amp; downloads']) {
    assert.ok(html.includes(label), label);
  }
  for (const id of [...html.matchAll(/aria-controls="([^"]+)"/g)].map(match => match[1])) {
    assert.ok(html.includes('id="' + id + '"'), 'Accordion has matching controlled content');
  }
});

test('Existing editing and export settings remain in the Inspector', () => {
  const html = render();
  for (const control of ['Start (s)', 'End (s)', 'Speed', 'Clip fit', 'Zoom', 'Horizontal crop', 'Vertical crop', 'Fade in and out', 'Clip volume', 'Clip name', 'Clip caption', 'Transcribe selected clip', 'Aspect ratio', 'Video fit', 'Background', 'Title', 'Caption', 'Text size', 'Custom text color', 'Mute video', 'Video volume', 'Text watermark', 'Resolution', 'Download selected clip', 'Export entire timeline (MP4)']) {
    assert.ok(html.includes(control), control);
  }
  assert.ok(html.includes('value="1.125"'), 'Trim start retains fractional-second precision');
  assert.ok(html.includes('value="70"'), 'Clip volume is separate');
  assert.ok(html.includes('value="80"'), 'Project volume is separate');
  assert.doesNotMatch(render({ mode: 'AI Clipping' }), /Export entire timeline/);
});

test('No selection keeps project settings but prevents clip downloads', () => {
  const html = render({ clip: null, asset: null });
  assert.match(html, /No clip selected/);
  assert.match(html, /disabled=""[^>]*>Download selected clip<\/button>/);
  assert.match(html, /Aspect ratio/);
  assert.doesNotMatch(html, /Transcribe selected clip/);
});

test('Processing shortcut and original job actions are preserved', () => {
  const active = { id: 'a', kind: 'extract', state: 'waiting', progress: 0 };
  const html = render({ job: active, jobs: [active], busy: true });
  assert.match(html, /View processing jobs/);
  assert.match(html, /Cancel queued job/);
  assert.match(html, /disabled=""[^>]*>Download selected clip<\/button>/);
  const completed = { id: 'b', kind: 'extract', state: 'completed', progress: 100, downloads: [{id: '1', label: 'Sample', url: 'https://example.test/clip.webm'}], zipUrl: 'https://example.test/clips.zip' };
  const done = render({ job: completed, jobs: [completed] });
  for (const control of ['Download Sample', 'Download all clips (ZIP)', 'Refresh download links', 'Previous processing jobs']) assert.ok(done.includes(control), control);
  assert.match(render({job: {id:'c', kind:'transcription', state:'completed'}}), /Add word captions/);
  assert.match(render({job: {id:'d', kind:'scenes', state:'completed', result:{scenes:[{}]}}}), /1 scenes detected/);
  assert.match(render({job: {id:'e', kind:'render', state:'completed', downloadUrl:'https://example.test/result.mp4'}}), /Download MP4/);
  assert.match(render({job: {id:'f', kind:'render', state:'failed'}}), /Processing failed/);
});

test('Inspector exposes saved transform controls and precise numeric inputs', () => {
  const html = render({clip:{...props.clip, positionX:25, rotation:45, opacity:75, flipX:true}});
  for (const label of ['Position X','Position Y','Rotation','Opacity','Flip horizontal','Flip vertical','Reset transform']) assert.ok(html.includes(label),label);
  assert.match(html,/aria-label="Position X value \(%\)"[^>]*value="25"/);
  assert.match(html,/aria-label="Rotation value \(°\)"[^>]*value="45"/);
  assert.match(html,/aria-pressed="true">Flip horizontal/);
});
