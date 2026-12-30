import { Link } from 'react-router-dom';

export const MODES = ['AI Clipping', 'Ranking Videos', 'Faceless Content', 'Manual Editing'];

export default function StudioToolbar({ name, setName, mode, setMode, clipCount, duration, onLeave, onUndo, onRedo, canUndo, canRedo, saving, saved, onSave, onExport, exportDisabled }) {
  return (
    <header className="studio-toolbar">
      <div className="studio-identity">
        <div className="studio-logo" aria-hidden="true">M<span></span></div>
        <div>
          <strong>MomentGrid <span>Studio</span></strong>
          <input aria-label="Project name" value={name} maxLength={80} onChange={event => setName(event.target.value)} />
        </div>
      </div>
      <div className="studio-mode-select">
        <label htmlFor="creation-mode">Creation mode</label>
        <select id="creation-mode" value={mode} onChange={event => setMode(event.target.value)}>
          {MODES.map(item => <option key={item} value={item}>{item === "AI Clipping" ? "Clipping Studio" : item === "Ranking Videos" ? "Ranking Studio" : item}</option>)}
        </select>
      </div>
      <div className="studio-toolbar-actions">
        <span className="studio-draft-status" >{saved ? "Saved" : "Unsaved"} · {clipCount} clips · {Math.round(duration)}s</span>
        <button className="studio-button studio-icon-button" disabled={!canUndo} onClick={onUndo} title="Undo last timeline edit" aria-label="Undo last timeline edit">↶</button>
        <button className="studio-button studio-icon-button" disabled={!canRedo} onClick={onRedo} title="Redo last timeline edit" aria-label="Redo last timeline edit">↷</button>
        <details className="studio-navigation"><summary className="studio-button">Workspace ▾</summary><div><Link className="studio-button" to="/dashboard" onClick={onLeave}>Dashboard</Link>
        <Link className="studio-button" to="/connections" onClick={onLeave}>Connections</Link>
        <Link className="studio-button" to="/github-workspace" onClick={onLeave}>GitHub</Link>
        <Link className="studio-button" to="/projects" onClick={onLeave}>Projects</Link></div></details><button className="studio-button" disabled={saving} onClick={onSave}>{saving ? "Saving…" : "Save project"}</button><button className="studio-button studio-primary" disabled={exportDisabled} onClick={onExport}>{mode === "AI Clipping" ? "Export current clip" : "Export video"}</button>
      </div>
    </header>
  );
}
