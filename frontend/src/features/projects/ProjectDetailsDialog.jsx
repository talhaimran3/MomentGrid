import { useEffect, useRef, useState } from 'react';
import { listProjects } from '../../api/studio.js';
import { cleanProjectDetails, projectFolders } from './project-details.js';
import './project-details.css';

export default function ProjectDetailsDialog({ initial, editing = false, creating = false, onConfirm, onCancel }) {
  const dialog = useRef(null);
  const [name, setName] = useState(initial.name || '');
  const [folder, setFolder] = useState(initial.folder || '');
  const [folders, setFolders] = useState([]);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    let mounted = true;
    listProjects().then(projects => {
      if (mounted) setFolders(projectFolders(projects));
    }).catch(() => {
      if (mounted) setWarning('Existing folders could not be loaded. You can still enter a folder name.');
    });
    return () => { mounted = false; if (element.open) element.close(); };
  }, []);

  function submit(event) {
    event.preventDefault();
    try { onConfirm(cleanProjectDetails(name, folder)); }
    catch (e) { setError(e.message); }
  }

  return <dialog ref={dialog} className="mg-project-details-dialog" aria-labelledby="mg-project-details-title"
    onCancel={event => { event.preventDefault(); onCancel(); }}>
    <form onSubmit={submit}>
      <h2 id="mg-project-details-title">{editing ? 'Rename or move project' : creating ? 'Create project' : 'Save project'}</h2>
      <label>Project name<input autoFocus required maxLength={80} value={name}
        onChange={event => setName(event.target.value)}/></label>
      <label>Save to folder<input list="mg-existing-project-folders" maxLength={60}
        placeholder="Projects (no folder)" value={folder} onChange={event => setFolder(event.target.value)}/></label>
      <datalist id="mg-existing-project-folders">{folders.map(item => <option key={item} value={item}/>)}</datalist>
      <small>Choose an existing folder or type a new one. Leave blank to save directly in Projects.</small>
      {warning && <small role="status">{warning}</small>}
      {error && <p role="alert">{error}</p>}
      <div className="mg-project-details-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="submit">{editing ? 'Save changes' : creating ? 'Create project' : 'Save project'}</button>
      </div>
    </form>
  </dialog>;
}
