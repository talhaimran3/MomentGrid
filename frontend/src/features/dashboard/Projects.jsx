import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProjectDetailsDialog from '../projects/ProjectDetailsDialog.jsx';
import { projectFolders, projectsInFolder } from '../projects/project-details.js';
import ProjectWorkspace from '../projects/ProjectWorkspace.jsx';
import { emptyProject } from '../projects/project-document.js';
import { createProject, deleteProject, listProjects, listProjectWorkspace, listVersions, saveVersion, changeVersion, updateProjectMetadata } from '../../api/studio.js';

function formatStorage(bytes) {
  if (!Number.isFinite(bytes)) return 'Unavailable';
  const mib = bytes / (1024 * 1024);
  if (mib >= 1024) return (mib / 1024).toFixed(2) + ' GiB';
  return mib.toFixed(1) + ' MiB';
}

export default function Projects() {
  const [params,setParams] = useSearchParams();
  const [creating,setCreating] = useState(false);
  const [projects, setProjects] = useState([]);
  const [storage, setStorage] = useState(null);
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
  async function refreshProjects() {
    const data = await listProjectWorkspace();
    setProjects(data.projects);
    setStorage(data.storage || null);
  }
  useEffect(() => {
    refreshProjects().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  async function remove(project) {
    if (!window.confirm('Delete "' + project.name + '" and its uploaded media and exports?')) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProject(project.id);
      setProjects(items => items.filter(p => p.id !== project.id));
      if (folderFilter !== 'all' && !projects.some(p => p.id !== project.id && 'folder:' + (p.folder || '') === folderFilter)) setFolderFilter('all');
      try { await refreshProjects(); }
      catch { setStorage(null); setError('Project deleted, but storage usage could not be refreshed.'); }
    } catch (e) { setError(e.message); }
    finally { setDeleting(false); }
  }
  async function create(details) {
    setCreating(false);setUpdating(true);setError('');
    try {
      const {id} = await createProject(emptyProject(details));
      setParams({project:id});
      await refreshProjects();
    } catch(e){setError(e.message);}
    finally{setUpdating(false);}
  }
  if (params.get('project')) return <ProjectWorkspace key={params.get('project')} id={params.get('project')} onBack={()=>{setParams({});refreshProjects().catch(e=>setError(e.message));}}/>;
  return <div className="mg-dashboard">
    <header className="mg-dashboard-heading"><div><h1>Projects</h1><p>Open and manage your saved edits.</p></div><button className="mg-primary-button" disabled={updating} onClick={()=>setCreating(true)}>New project</button></header>
    {error && <p role="alert">{error}</p>}
    <section className="mg-dashboard-panel mg-workspace-storage">
      <div className="mg-workspace-storage-heading">
        <div><h2>Workspace storage</h2><small>Tracked media and reserved capacity across the workspace.</small></div>
        <button onClick={() => refreshProjects().catch(e => setError(e.message))} disabled={loading || deleting}>Refresh usage</button>
      </div>
      {storage ? <>
        <strong>{formatStorage(storage.usedBytes)} / {formatStorage(storage.limitBytes)} allocated</strong>
        <progress aria-label="Workspace storage allocated" max={storage.limitBytes} value={Math.min(storage.usedBytes, storage.limitBytes)}/>
        <div className="mg-storage-details">
          <span>{formatStorage(storage.storedBytes)} recorded media</span>
          <span>{formatStorage(storage.reservedBytes)} reserved</span>
          <span>{formatStorage(storage.availableBytes)} available</span>
          <span>{storage.projectCount} saved projects</span>
        </div>
        {storage.usedBytes >= storage.limitBytes * 0.8 && <p role="status">Storage is {storage.availableBytes === 0 ? 'full' : 'nearly full'}. Back up and delete unused projects to free capacity.</p>}
        <small>Reservations include project overhead, pending uploads and output jobs. This is an application allowance, not a live R2 billing meter.</small>
      </> : <p>{loading ? 'Calculating usage…' : 'Storage usage unavailable. Refresh to try again.'}</p>}
    </section>
    <section className="mg-dashboard-panel">
      <div className="mg-project-folder-filter"><label htmlFor="mg-project-folder-filter">Folder</label>
        <select id="mg-project-folder-filter" value={folderFilter} onChange={event => setFolderFilter(event.target.value)}>
          <option value="all">All projects</option><option value="folder:">Projects (no folder)</option>
          {folders.map(folder => <option key={folder} value={'folder:' + folder}>{folder}</option>)}
        </select>
      </div>
      {loading ? <p role="status">Loading projects…</p> : !visibleProjects.length ? <p>{projects.length ? 'No projects in this folder.' : 'No saved projects.'}</p> : visibleProjects.map(project =>
        <div key={project.id} className="mg-project-row">
          <Link to={'/projects?project=' + project.id}><strong>{project.name || 'Untitled project'}</strong><small>{project.folder || 'Projects (no folder)'} · Updated {new Date(project.updatedAt).toLocaleString()}</small><small>{project.mediaCount??0} files · {project.groupCount??0} edit groups</small>{project.storage && <small>{formatStorage(project.storage.storedBytes)} recorded · {formatStorage(project.storage.usedBytes)} allocated</small>}</Link>
          <div className="mg-project-actions"><Link className="mg-project-open" to={'/studio?project=' + project.id}>Open timeline</Link><button disabled={updating || deleting} onClick={() => setEditing(project)}>Rename / move</button><button onClick={()=>snapshot(project)}>Save version</button><button onClick={()=>showVersions(project.id)}>Versions</button><button disabled={deleting || updating} onClick={() => remove(project)}>Delete</button></div>
          {versions[project.id] && <div className="mg-project-versions">{versions[project.id].length===0?<p>No saved versions.</p>:versions[project.id].map(version=><div key={version.id}><strong>{version.name}</strong><small>{new Date(version.createdAt).toLocaleString()}</small><button onClick={()=>versionAction(project.id,version.id,'restore')}>Restore</button><button onClick={()=>versionAction(project.id,version.id,'delete')}>Delete version</button></div>)}</div>}
        </div>)}
    </section>
    {creating && <ProjectDetailsDialog creating initial={{name:'',folder:folderFilter.startsWith('folder:')?folderFilter.slice(7):''}} onConfirm={create} onCancel={()=>setCreating(false)}/>}
    {editing && <ProjectDetailsDialog initial={editing} editing onConfirm={renameOrMove} onCancel={() => setEditing(null)}/>}
  </div>;
}
