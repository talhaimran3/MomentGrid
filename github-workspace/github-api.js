// Server-side only. Pass the token from private server configuration.
export function createGitHubApi(token, fetchRequest = fetch) {
  if (!token) throw new Error('GitHub token is required.');

  async function request(path) {
    const response = await fetchRequest('https://api.github.com' + path, {
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      signal: AbortSignal.timeout(15000),
      redirect: 'error'
    });
    if (!response.ok) {
      throw new Error('GitHub request failed (HTTP ' + response.status + ').');
    }
    return response.json();
  }

  async function listPages(path) {
    const items = [];
    for (let page = 1; page <= 100; page += 1) {
      const separator = path.includes('?') ? '&' : '?';
      const batch = await request(path + separator + 'per_page=100&page=' + page);
      if (!Array.isArray(batch)) throw new Error('Unexpected GitHub response.');
      items.push(...batch);
      if (batch.length < 100) return items;
    }
    throw new Error('Repository listing exceeded the workspace page limit.');
  }

  return {
    getAccount: () => request('/user'),
    listOrganizations: () => listPages('/user/orgs'),
    listRepositories: () => listPages('/user/repos?affiliation=owner,collaborator,organization_member')
  };
}
