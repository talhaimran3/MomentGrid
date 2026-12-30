// Public metadata only. Never automatically download or approve a file.
export async function findStockSources(query, request = fetch) {
  if (typeof query !== 'string' || !query.trim() || query.length > 150) {
    throw Object.assign(new Error('Enter a stock search term up to 150 characters.'),{status:400});
  }
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.search = new URLSearchParams({action:'query',generator:'search',gsrsearch:query.trim(),gsrnamespace:'6',
    gsrlimit:'15',prop:'imageinfo',iiprop:'mime|extmetadata',format:'json'});
  const response = await request(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MomentGrid/0.2 (https://github.com/talhaimran3/MomentGrid)'}});
  if (!response.ok) throw new Error('Stock metadata unavailable.');
  const body=await response.json();
  const allowed=new Set(['Public domain','CC0','CC0 1.0','CC BY 2.0','CC BY 3.0','CC BY 4.0','CC BY-SA 3.0','CC BY-SA 4.0']);
  return Object.values(body.query?.pages || {}).flatMap(page=>{
    const info=page.imageinfo?.[0];
    const licence=info?.extmetadata?.LicenseShortName?.value;
    if(!Number.isSafeInteger(page.pageid)||!allowed.has(licence)||!['image/','video/'].some(prefix=>info.mime?.startsWith(prefix)))return [];
    return [{id:page.pageid,title:String(page.title || '').slice(0,250),licence,url:'https://commons.wikimedia.org/?curid='+page.pageid}];
  });
}
