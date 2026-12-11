const base = 'https://chunkichip.com';

export function sitemapResponse(paths: string[], index = false) {
  const root = index ? 'sitemapindex' : 'urlset';
  const entry = index ? 'sitemap' : 'url';
  const elements = paths.map(path => `<${entry}><loc>${base}${path}</loc></${entry}>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${elements}\n</${root}>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}
