import { useEffect, useState } from 'react';
import './studio-layout.css';

export default function StudioLayout({ toolbar, library, preview, inspector, timeline }) {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('momentgrid.theme') === 'dark'; } catch { return false; }
  });
  const [left, setLeft] = useState(250);
  const [right, setRight] = useState(250);
  const [drawer, setDrawer] = useState(null);
  const [focus, setFocus] = useState(false);
  function toggleDrawer(name) {
    setDrawer(previous => previous === name ? null : name);
  }
  useEffect(() => {
    try { localStorage.setItem('momentgrid.theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);

  function resize(event, side) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = event.clientX;
    const initial = side === 'left' ? left : right;
    const setter = side === 'left' ? setLeft : setRight;
    const target = event.currentTarget;
    function move(e) {
      setter(Math.max(180, Math.min(340, initial + (e.clientX - start) * (side === 'left' ? 1 : -1))));
    }
    function stop() {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('lostpointercapture', stop);
    }
    target.addEventListener('pointermove', move);
    target.addEventListener('lostpointercapture', stop);
  }

  function divider(side, value, setter) {
    return <div className="studio-divider" role="separator" aria-label={side + ' panel width'} aria-orientation="vertical" aria-valuemin={180} aria-valuemax={340} aria-valuenow={value} tabIndex={0}
      onPointerDown={event => resize(event, side)}
      onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        setter(old => Math.max(180, Math.min(340, old + (event.key === 'ArrowRight' ? 10 : -10) * (side === 'left' ? 1 : -1))));
      }}/>;
  }

  return (
    <main className={"studio-shell" + (focus ? " studio-focus" : "")} data-drawer={drawer || ""} data-theme={dark ? 'dark' : 'light'}>
      <div className="studio-theme-row"><button type="button" className="studio-button studio-focus-button" aria-pressed={focus} onClick={() => { setFocus(value => !value); setDrawer(null); }}>{focus ? "Exit focus" : "Focus preview"}</button><button type="button" className="studio-theme-switch" role="switch" aria-label="Dark theme" aria-checked={dark} onClick={() => setDark(value => !value)}><span aria-hidden="true">☀</span><span aria-hidden="true">☾</span><i aria-hidden="true"/></button></div>
      {toolbar}
      <div className="studio-workspace" style={{ '--studio-left': left + 'px', '--studio-right': right + 'px' }}>
        <div className="studio-dock studio-dock-library">{library}</div>
        {divider('left', left, setLeft)}
        <div className="studio-dock studio-dock-preview">{preview}</div>
        {divider('right', right, setRight)}
        <div className="studio-dock studio-dock-inspector">{inspector}</div>
      </div>
      {timeline}
      <nav className="studio-mobile-tools" aria-label="Studio tools">
        <button type="button" aria-pressed={drawer === 'library'} onClick={() => toggleDrawer('library')}>Media & tools</button>
        <button type="button" aria-pressed={!drawer} onClick={() => setDrawer(null)}>Preview & timeline</button>
        <button type="button" aria-pressed={drawer === 'inspector'} onClick={() => toggleDrawer('inspector')}>Properties</button>
      </nav>
    </main>
  );
}
