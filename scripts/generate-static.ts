import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

type Post = { title: string; date: string; route: string; excerpt: string };
const root = process.cwd();
const site = 'https://blog.namedlxd.top';

async function files(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    const nested = await Promise.all(
        entries.map((entry) => {
            const file = path.join(dir, entry.name);
            return entry.isDirectory() ? files(file) : file;
        })
    );
    return nested.flat().filter((file) => /\.mdx?$/.test(file));
}

const posts: Post[] = [];
for (const file of await files(path.join(root, 'article'))) {
    const source = await readFile(file, 'utf8');
    const { data, excerpt } = matter(source, { excerpt: true });
    const relative = path.relative(root, file);
    const route = `/${relative.slice(0, -path.basename(file).length)}.html`;
    posts.push({
        title: data.title ?? '',
        date: new Date(data.date ?? 0).toISOString(),
        route,
        excerpt: excerpt ?? '',
    });
}
posts.sort((a, b) => b.date.localeCompare(a.date));

const output = path.join(root, 'doc_build');
await mkdir(output, { recursive: true });
const escapeXml = (value: string) =>
    value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
const items = posts
    .map(
        (post) =>
            `\n    <item>\n      <title>${escapeXml(
                post.title
            )}</title>\n      <link>${site}${
                post.route
            }</link>\n      <guid>${site}${post.route}</guid>\n      <pubDate>${
                post.date
            }</pubDate>\n      <description>${escapeXml(
                post.excerpt
            )}</description>\n    </item>`
    )
    .join('');
await writeFile(
    path.join(output, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Dongdong's Blog</title><link>${site}</link><description>技术、工作与生活里的长期思考</description>${items}\n  </channel></rss>\n`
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
        .map((url) => `<url><loc>${site}${url}</loc></url>`)
        .join('')}</urlset>\n`
);
await writeFile(
    path.join(output, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`
);
console.log(`Generated RSS, sitemap and robots.txt for ${posts.length} posts.`);
