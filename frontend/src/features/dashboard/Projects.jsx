import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProject, listProjects, listVersions, saveVersion, changeVersion } from '../../api/studio.js';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [versions,setVersions] = useState({});
  async function showVersions(id) {
    try { const rows=await listVersions(id);setVersions(old=>({...old,[id]:rows})); }
    catch(e){setError(e.message);}
  }
  async function snapshot(project) {
    const name=window.prompt('Name this saved project version');
    if(!name?.trim())return;
    try{await saveVersion(project.id,name);await showVersions(project.id);}catch(e){setError(e.message);}
  }
  async function versionAction(id,versionId,action) {
    if(!window.confirm(action==='restore'?'Restore this saved version? Save any open Studio edits first.':'Delete this version?'))return;
    try{await changeVersion(id,versionId,action);await showVersions(id);setProjects(await listProjects());}catch(e){setError(e.message);}
  }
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
          <div className="mg-project-actions"><button onClick={()=>snapshot(project)}>Save version</button><button onClick={()=>showVersions(project.id)}>Versions</button><button disabled={deleting} onClick={() => remove(project)}>Delete</button></div>
          {versions[project.id] && <div className="mg-project-versions">{versions[project.id].length===0?<p>No saved versions.</p>:versions[project.id].map(version=><div key={version.id}><strong>{version.name}</strong><small>{new Date(version.createdAt).toLocaleString()}</small><button onClick={()=>versionAction(project.id,version.id,'restore')}>Restore</button><button onClick={()=>versionAction(project.id,version.id,'delete')}>Delete version</button></div>)}</div>}
        </div>)}
    </section>
  </div>;
}
