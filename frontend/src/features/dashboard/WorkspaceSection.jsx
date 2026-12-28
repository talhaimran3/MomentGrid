import { Link } from 'react-router-dom';
import { WorkspaceIcon } from '../../layouts/AppLayout.jsx';

export const pendingSections = [
  { path: '/projects', title: 'Projects', icon: 'folder', summary: 'Manage saved video projects.', pending: 'Persistent project storage is not connected. Create a local draft in Studio.', action: 'Open Studio', target: '/studio' },
  { path: '/research', title: 'Research', icon: 'search', summary: 'Discover trends, creators and approved clipping opportunities.', pending: 'Research tools are planned. No external content is fetched automatically.', action: 'View connections', target: '/connections' },
  { path: '/media-library', title: 'Media Library', icon: 'media', summary: 'Organize source footage and generated assets.', pending: 'Private R2 media uploads are not connected to Studio yet. Local file imports are available in Studio.', action: 'Import local media', target: '/studio' },
  { path: '/processing', title: 'Processing', icon: 'queue', summary: 'Monitor media analysis and rendering jobs.', pending: 'The BullMQ worker supports diagnostic jobs. Live job listing is not connected to this page yet.', action: 'View worker diagnostics', target: '/connections' },
  { path: '/approvals', title: 'Approvals', icon: 'check', summary: 'Review videos before publishing.', pending: 'The project approval workflow is not connected. Nothing is automatically published.', action: 'Open Studio', target: '/studio' },
  { path: '/publishing', title: 'Publishing', icon: 'calendar', summary: 'Manage channels and scheduled uploads.', pending: 'YouTube connection management is available. Upload and scheduling workflows are pending.', action: 'Manage channel connection', target: '/connections' },
  { path: '/analytics', title: 'Analytics', icon: 'chart', summary: 'Track views, engagement and earnings.', pending: 'Analytics retrieval is not connected. No performance metrics are available.', action: 'View connections', target: '/connections' },
  { path: '/settings', title: 'Settings', icon: 'settings', summary: 'Manage workspace preferences and resource limits.', pending: 'Preferences and quota controls are planned. Infrastructure configuration remains in Connections.', action: 'View connections', target: '/connections' },
];

export default function WorkspaceSection({ section }) {
  return <div className="mg-dashboard">
    <header className="mg-dashboard-heading"><div><h1>{section.title}</h1><p>{section.summary}</p></div></header>
    <section className="mg-dashboard-panel mg-pending-section">
      <div className="mg-empty-state"><span className="mg-empty-icon"><WorkspaceIcon name={section.icon} size={30}/></span>
        <h2>Not connected yet</h2><p>{section.pending}</p><Link className="mg-primary-button" to={section.target}>{section.action}<WorkspaceIcon name="arrow" size={16}/></Link></div>
    </section>
  </div>;
}
