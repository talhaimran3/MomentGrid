import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProject, listProjects } from '../../api/studio.js';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    listProjects().then(setProjects).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  async function remove(project) {
    if (!window.confirm('Delete "' + project.name + '" and its uploaded media and exports?')) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProject(project.id);
      setProjects(items => items.filter(p => p.id !== project.id));
    } catch (e) { setError(e.message); }
    finally { setDeleting(false); }
  }
  return <div className="mg-dashboard">
    <header className="mg-dashboard-heading"><div><h1>Projects</h1><p>Open and manage your saved edits.</p></div><Link className="mg-primary-button" to="/studio">New project</Link></header>
    {error && <p role="alert">{error}</p>}
    <section className="mg-dashboard-panel">
      {loading ? <p role="status">Loading projects…</p> : !projects.length ? <p>No saved projects.</p> : projects.map(project =>
        <div key={project.id} className="mg-project-row">
          <Link to={'/studio?project=' + project.id}><strong>{project.name || 'Untitled project'}</strong><small>Updated {new Date(project.updatedAt).toLocaleString()}</small></Link>
          <button disabled={deleting} onClick={() => remove(project)}>Delete</button>
        </div>)}
    </section>
  </div>;
}
