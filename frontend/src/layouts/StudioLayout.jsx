import { useEffect, useState } from 'react';
import './studio-layout.css';

function preference() {
  try {
    const saved = JSON.parse(localStorage.getItem('momentgrid.studio.layout') || '{}');
    return {
      left: Math.max(180, Math.min(340, Number(saved.left) || 180)),
      right: Math.max(220, Math.min(360, Number(saved.right) || 220)),
      height: Math.max(130, Math.min(340, Number(saved.height) || 180))
    };
  } catch { return { left: 180, right: 220, height: 180 }; }
}

export default function StudioLayout({ toolbar, library, preview, inspector, timeline }) {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('momentgrid.theme') === 'dark'; } catch { return false; }
  });
  const [sizes, setSizes] = useState(preference);
  const [drawer, setDrawer] = useState(null);
  const [layout, setLayout] = useState('editing');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [tool, setTool] = useState(null);
  const [property, setProperty] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('momentgrid.theme', dark ? 'dark' : 'light');
      localStorage.setItem('momentgrid.studio.layout', JSON.stringify(sizes));
    } catch {}
  }, [dark, sizes]);

  function chooseLayout(value) {
    setLayout(value);
    setDrawer(null);
    setLeftOpen(value === 'editing');
    setRightOpen(value === 'editing');
  }
  function openTool(name) {
    setTool({ name });
    setLeftOpen(true);
    setDrawer('library');
    if (layout === 'preview') setLayout('editing');
  }
  function openProperty(name, scope, section) {
    setProperty({ name, scope, section });
    setTool(null);
    setRightOpen(true);
    setDrawer('inspector');
    if (layout === 'preview') setLayout('editing');
  }
  function changeSize(key, value, min, max) {
    setSizes(previous => ({ ...previous, [key]: Math.max(min, Math.min(max, value)) }));
  }
  function handle(key, label, min, max, direction) {
    const horizontal = key !== 'height';
    return <div className={'studio-resizer studio-resizer-' + key} role="separator" aria-label={label}
      aria-orientation={horizontal ? 'vertical' : 'horizontal'} aria-valuemin={min} aria-valuemax={max} aria-valuenow={sizes[key]} tabIndex={0}
      onPointerDown={event => {
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        const start = horizontal ? event.clientX : event.clientY;
        const initial = sizes[key];
        function move(e) { changeSize(key, initial + ((horizontal ? e.clientX : e.clientY) - start) * direction, min, max); }
        function stop() { target.removeEventListener('pointermove', move); target.removeEventListener('lostpointercapture', stop); }
        target.addEventListener('pointermove', move);
        target.addEventListener('lostpointercapture', stop);
      }}
      onKeyDown={event => {
        const keys = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        changeSize(key, sizes[key] + (event.key === keys[1] ? 10 : -10) * direction, min, max);
      }}/>;
  }
  const tools = [['Media','▦'],['Clipping','✂'],['Ranking','☷'],['AI moments','✧'],['Script','T'],['Voiceover','♪']];
  const propertyTools = [['Captions','CC','Project','transcript'],['Text','Aa','Project','type'],['Audio','♫','Clip','audio'],['Colour','◐','Clip','color'],['Templates','▤','Project','presets'],['Quality & jobs','✓','Export','jobs']];
  return <main className={'studio-shell studio-v3' + (layout === 'preview' ? ' studio-focus' : '')}
    data-layout={layout} data-left={leftOpen} data-right={rightOpen} data-drawer={drawer || ''} data-theme={dark ? 'dark' : 'light'}
    style={{ '--studio-left': sizes.left + 'px', '--studio-right': sizes.right + 'px', '--studio-timeline-height': sizes.height + 'px' }}>
    {toolbar}
    <div className="studio-workspace-controls">
      <div className="studio-layout-switch" role="group" aria-label="Workspace layout">
        {['editing','timeline','preview'].map(value => <button key={value} className="studio-button" aria-pressed={layout === value} onClick={() => chooseLayout(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}
      </div>
      <div className="studio-layout-actions">
        <button className="studio-button" title="Toggle media panel" aria-pressed={leftOpen} onClick={() => { setLeftOpen(value => !value); setDrawer(null); }}>Media</button>
        <button className="studio-button" title="Toggle properties" aria-pressed={rightOpen} onClick={() => { setRightOpen(value => !value); setDrawer(null); }}>Properties</button>
        <button className="studio-button" onClick={() => setSizes({ left: 180, right: 220, height: 180 })}>Reset layout</button>
        <button className="studio-button studio-icon-button" role="switch" aria-label="Dark theme" aria-checked={dark} onClick={() => setDark(value => !value)}>{dark ? '☀' : '☾'}</button>
      </div>
    </div>
    <div className="studio-workspace">
      <nav className="studio-tool-rail" aria-label="Content tools">
        {tools.map(([name, icon]) => <button key={name} title={name} aria-label={name} aria-pressed={tool?.name === name && leftOpen} onClick={() => { setProperty(null); openTool(name); }}>{icon}</button>)}
        {propertyTools.map(([name, icon, scope, section]) => <button key={name} title={name} aria-label={name} aria-pressed={property?.name === name && rightOpen} onClick={() => openProperty(name,scope,section)}>{icon}</button>)}
      </nav>
      <div className="studio-dock studio-dock-library">{library(tool)}</div>
      {handle('left','Media panel width',180,340,1)}
      <div className="studio-dock studio-dock-preview">{preview}</div>
      {handle('right','Properties panel width',220,360,-1)}
      <div className="studio-dock studio-dock-inspector">{inspector(property)}</div>
    </div>
    {handle('height','Timeline height',130,340,-1)}
    {timeline}
    <nav className="studio-mobile-tools" aria-label="Studio tools">
      <button aria-pressed={drawer === 'library'} onClick={() => setDrawer(old => old === 'library' ? null : 'library')}>Media & tools</button>
      <button aria-pressed={!drawer} onClick={() => { setDrawer(null); if (layout === 'preview') chooseLayout('editing'); }}>Preview & timeline</button>
      <button aria-pressed={drawer === 'inspector'} onClick={() => setDrawer(old => old === 'inspector' ? null : 'inspector')}>Properties</button>
    </nav>
  </main>;
}
