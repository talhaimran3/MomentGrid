// Fixed public API origin: never fetch URLs supplied by users.
export async function findFactSources(query, request = fetch) {
  if (typeof query !== 'string' || !query.trim() || query.length > 150) {
    throw Object.assign(new Error('Enter a topic up to 150 characters.'), { status: 400 });
  }
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: query.trim(), srnamespace: '0', srlimit: '5', srprop: '', format: 'json' });
  const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'MomentGrid/0.1 (https://github.com/talhaimran3/MomentGrid)' } });
  if (!response.ok) throw new Error('Source service unavailable.');
  const body = await response.json();
  if (!Array.isArray(body.query?.search)) throw new Error('Invalid source response.');
  return body.query.search.slice(0,5).filter(item => Number.isSafeInteger(item.pageid) && item.pageid > 0 && typeof item.title === 'string').map(item => ({
    title: item.title.slice(0,250), url: 'https://en.wikipedia.org/?curid=' + item.pageid, provider: 'Wikipedia'
  }));
}
