import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { logout } from '../api/auth.js';
import './app-layout.css';

export const workspaceSections = [
  { label: 'Workspace', links: [
    { path: '/dashboard', name: 'Dashboard', icon: 'home' },
    { path: '/projects', name: 'Projects', icon: 'folder' },
    { path: '/research', name: 'Research', icon: 'search' },
  ] },
  { label: 'Production', links: [
    { path: '/media-library', name: 'Media Library', icon: 'media' },
    { path: '/studio', name: 'Studio', icon: 'studio' },
    { path: '/processing', name: 'Processing', icon: 'queue' },
    { path: '/approvals', name: 'Approvals', icon: 'check' },
  ] },
  { label: 'Distribution', links: [
    { path: '/publishing', name: 'Publishing', icon: 'calendar' },
    { path: '/analytics', name: 'Analytics', icon: 'chart' },
  ] },
  { label: 'System', links: [
    { path: '/ai-models', name: 'AI Models', icon: 'spark' },
    { path: '/connections', name: 'Connections', icon: 'plug' },
    { path: '/github-workspace', name: 'GitHub Workspace', icon: 'code' },
    { path: '/settings', name: 'Settings', icon: 'settings' },
  ] }
];

const iconPaths = {
  home: 'M3 10l9-7 9 7v10H5V10 M9 20v-7h6v7',
  folder: 'M3 7h7l2 3h9v10H3z M3 7V4h8l2 3h8v3',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l5 5',
  media: 'M3 4h18v16H3z M3 8h18 M3 16h18 M8 4v16 M16 4v16',
  studio: 'M3 10h18v10H3z M3 10l-1-5 17-4 1 5z M8 3l3 5 M14 2l3 5',
  queue: 'M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1',
  check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M8 12l3 3 5-6',
  calendar: 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3',
  chart: 'M3 3v18h18 M8 17v-5 M13 17V8 M18 17V4',
  plug: 'M8 3v5 M16 3v5 M6 8h12v3a6 6 0 0 1-6 6 6 6 0 0 1-6-6z M12 17v4',
  code: 'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  clip: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M9 7l12 13 M9 17L21 4',
  rank: 'M9 3L6 21 M18 3l-3 18 M3 9h18 M2 15h18',
  spark: 'M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7L12 2',
  arrow: 'M4 12h16 M14 6l6 6-6 6',
};

export function WorkspaceIcon({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name] || iconPaths.folder}/></svg>;
}

export default function AppLayout({ email, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    setSigningOut(true);
    setError('');
    try {
      await logout();
      window.location.assign('/');
    } catch {
      setError('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }

  return (
    <div className="mg-app">
      <aside className={'mg-sidebar ' + (menuOpen ? 'mg-menu-open' : '')}>
        <div className="mg-brand"><NavLink to="/dashboard" onClick={() => setMenuOpen(false)} aria-label="MomentGrid dashboard"><span className="mg-logo">M<span/></span><strong>MomentGrid</strong></NavLink>
          <button className="mg-menu-toggle" type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-controls="mg-main-nav">{menuOpen ? 'Close' : 'Menu'}</button>
        </div>
        <nav id="mg-main-nav" className="mg-nav" aria-label="Main navigation">
          {workspaceSections.map(section => <div className="mg-nav-group" key={section.label}>
            <span className="mg-nav-label">{section.label}</span>
            {section.links.map(link => <NavLink key={link.path} to={link.path} end={link.path === '/dashboard'} onClick={() => setMenuOpen(false)}
              className={({ isActive }) => 'mg-nav-link' + (isActive ? ' is-active' : '')}>
              <WorkspaceIcon name={link.icon}/><span>{link.name}</span>
            </NavLink>)}
          </div>)}
        </nav>
        <div className="mg-workspace-status"><span/> Private workspace</div>
      </aside>
      <div className="mg-workspace">
        <header className="mg-topbar">
          <span className="mg-workspace-name">Content workspace</span>
          <div className="mg-account"><span className="mg-account-avatar" aria-hidden="true">{email ? email.charAt(0).toUpperCase() : 'M'}</span>
            <span className="mg-account-email" title={email}>{email || 'Signed in'}</span>
            <button type="button" className="mg-secondary-button" disabled={signingOut} onClick={signOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button></div>
        </header>
        {error && <p className="mg-account-error" role="alert">{error}</p>}
        <main className="mg-main">{children}</main>
      </div>
    </div>
  );
}
