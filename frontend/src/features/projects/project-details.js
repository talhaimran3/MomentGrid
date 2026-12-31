// Folder names are labels in the Projects page, not storage paths.
export function projectFolders(projects) {
  return [...new Set(projects.map(project => project.folder || '').filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

export function cleanProjectDetails(name, folder = '') {
  const details = { name: name.trim(), folder: folder.trim() };
  if (!details.name || details.name.length > 80) throw new Error('Enter a project name (1–80 characters).');
  if (details.folder.length > 60 || /[\\/\u0000-\u001F\u007F]/.test(details.folder)) {
    throw new Error('Folder names must be 60 characters or fewer and cannot contain path separators.');
  }
  return details;
}

export function projectsInFolder(projects, filter) {
  if (filter === 'all') return projects;
  return projects.filter(project => 'folder:' + (project.folder || '') === filter);
}
