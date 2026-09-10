import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ArticleCatalog } from '../content/article-catalog';
import { siteConfig } from '../site.config';

const root = process.cwd();
const posts = new ArticleCatalog({
    postsDir: siteConfig.articlesDir,
    rootDir: root,
}).getPosts();
const output = path.join(root, 'doc_build');
await mkdir(output, { recursive: true });

const escapeXml = (value: string) =>
    value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
const absoluteUrl = (route: string) => new URL(route, siteConfig.url).href;
const items = posts
    .map(
        (post) => `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${absoluteUrl(post.route)}</link>
      <guid>${absoluteUrl(post.route)}</guid>
      <pubDate>${new Date(`${post.date}Z`).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>
    </item>`
    )
    .join('');

await writeFile(
    path.join(output, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(
        siteConfig.title
    )}</title><link>${siteConfig.url}</link><description>${escapeXml(
        siteConfig.description
    )}</description>${items}
  </channel></rss>\n`
);
const urls = [
    '/',
    '/about.html',
    '/article/archives.html',
    ...posts.map((post) => post.route),
];
await writeFile(
    path.join(output, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls
        .map((url) => `<url><loc>${absoluteUrl(url)}</loc></url>`)
        .join('')}</urlset>\n`
);
await writeFile(
    path.join(output, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`
);
console.log(`Generated RSS, sitemap and robots.txt for ${posts.length} posts.`);
