import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProjectDetailsDialog from '../projects/ProjectDetailsDialog.jsx';
import { projectFolders, projectsInFolder } from '../projects/project-details.js';
import { deleteProject, listProjects, listVersions, saveVersion, changeVersion, updateProjectMetadata } from '../../api/studio.js';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [folderFilter, setFolderFilter] = useState('all');
  const folders = projectFolders(projects);
  const visibleProjects = projectsInFolder(projects, folderFilter);

  async function renameOrMove(details) {
    const project = editing;
    setEditing(null);
    setUpdating(true);
    setError('');
    try {
      const updated = await updateProjectMetadata(project.id, details);
      setProjects(items => items.map(item => item.id === project.id ? { ...item, ...updated } : item));
      if (folderFilter !== 'all') setFolderFilter('folder:' + updated.folder);
      try { setProjects(await listProjects()); }
      catch (e) { setError('Changes saved, but the project list could not be refreshed.'); }
    } catch (e) { setError(e.message); }
    finally { setUpdating(false); }
  }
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
    try{await changeVersion(id,versionId,action);await showVersions(id);setProjects(await listProjects());if(action==='restore')setFolderFilter('all');}catch(e){setError(e.message);}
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
      if (folderFilter !== 'all' && !projects.some(p => p.id !== project.id && 'folder:' + (p.folder || '') === folderFilter)) setFolderFilter('all');
    } catch (e) { setError(e.message); }
    finally { setDeleting(false); }
  }
  return <div className="mg-dashboard">
    <header className="mg-dashboard-heading"><div><h1>Projects</h1><p>Open and manage your saved edits.</p></div><Link className="mg-primary-button" to="/studio">New project</Link></header>
    {error && <p role="alert">{error}</p>}
    <section className="mg-dashboard-panel">
      <div className="mg-project-folder-filter"><label htmlFor="mg-project-folder-filter">Folder</label>
        <select id="mg-project-folder-filter" value={folderFilter} onChange={event => setFolderFilter(event.target.value)}>
          <option value="all">All projects</option><option value="folder:">Projects (no folder)</option>
          {folders.map(folder => <option key={folder} value={'folder:' + folder}>{folder}</option>)}
        </select>
      </div>
      {loading ? <p role="status">Loading projects…</p> : !visibleProjects.length ? <p>{projects.length ? 'No projects in this folder.' : 'No saved projects.'}</p> : visibleProjects.map(project =>
        <div key={project.id} className="mg-project-row">
          <Link to={'/studio?project=' + project.id}><strong>{project.name || 'Untitled project'}</strong><small>{project.folder || 'Projects (no folder)'} · Updated {new Date(project.updatedAt).toLocaleString()}</small></Link>
          <div className="mg-project-actions"><Link className="mg-project-open" to={'/studio?project=' + project.id}>Open in Studio</Link><button disabled={updating || deleting} onClick={() => setEditing(project)}>Rename / move</button><button onClick={()=>snapshot(project)}>Save version</button><button onClick={()=>showVersions(project.id)}>Versions</button><button disabled={deleting || updating} onClick={() => remove(project)}>Delete</button></div>
          {versions[project.id] && <div className="mg-project-versions">{versions[project.id].length===0?<p>No saved versions.</p>:versions[project.id].map(version=><div key={version.id}><strong>{version.name}</strong><small>{new Date(version.createdAt).toLocaleString()}</small><button onClick={()=>versionAction(project.id,version.id,'restore')}>Restore</button><button onClick={()=>versionAction(project.id,version.id,'delete')}>Delete version</button></div>)}</div>}
        </div>)}
    </section>
    {editing && <ProjectDetailsDialog initial={editing} editing onConfirm={renameOrMove} onCancel={() => setEditing(null)}/>}
  </div>;
}
