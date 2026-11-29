import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
    mkdir,
    readFile,
    readdir,
    rename,
    unlink,
    writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const rootDir = process.cwd();
const outputDir = path.join(rootDir, 'doc_build');
const builtImageDir = path.join(outputDir, 'static/image');

async function allFiles(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    const nested = await Promise.all(
        entries.map((entry) => {
            const file = path.join(dir, entry.name);
            return entry.isDirectory() ? allFiles(file) : [file];
        })
    );
    return nested.flat();
}

async function optimizeBuffer(
    source: Buffer,
    extension: string
): Promise<Buffer> {
    let pipeline = sharp(source).resize({
        width: 1800,
        height: 1800,
        fit: 'inside',
        withoutEnlargement: true,
    });
    if (extension === '.png') pipeline = pipeline.png({ compressionLevel: 9 });
    else if (extension === '.webp') pipeline = pipeline.webp({ quality: 82 });
    else {
        pipeline = pipeline.jpeg({
            quality: 82,
            progressive: true,
            mozjpeg: true,
        });
    }
    const optimized = await pipeline.toBuffer();
    return optimized.length < source.length ? optimized : source;
}

function contentHash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex').slice(0, 8);
}

// 1. Copy and optimize co-located relative images referenced in built article HTML.
let copiedCount = 0;
const articleHtmlFiles = (
    await allFiles(path.join(outputDir, 'article'))
).filter((file) => file.endsWith('.html'));

if (articleHtmlFiles.length > 0) {
    await mkdir(builtImageDir, { recursive: true });
}

for (const htmlFile of articleHtmlFiles) {
    const slug = path.basename(htmlFile, '.html');
    const sourceArticleDir = path.join(rootDir, 'article', slug);
    const html = await readFile(htmlFile, 'utf8');
    let updated = html;

    const imgRegex = /<img\b([^>]*?)\bsrc=(["'])\.\/([^"']+)\2([^>]*)>/gi;
    const matches = [...html.matchAll(imgRegex)];

    for (const match of matches) {
        const [fullTag, beforeSrc, quote, relPath, afterSrc] = match;
        const sourceFile = path.resolve(sourceArticleDir, relPath);
        if (
            !sourceFile.startsWith(sourceArticleDir + path.sep) ||
            !existsSync(sourceFile)
        ) {
            continue;
        }

        const extension = path.extname(sourceFile).toLowerCase();
        const raw = await readFile(sourceFile);
        const output = /\.(jpe?g|png|webp)$/i.test(extension)
            ? await optimizeBuffer(raw, extension)
            : raw;
        const base = path.basename(sourceFile, extension);
        const fileName = `${base}.${contentHash(output)}${extension}`;
        await writeFile(path.join(builtImageDir, fileName), output);
        copiedCount += 1;

        const hasLoading = /\bloading\s*=/i.test(beforeSrc + afterSrc);
        const hasDecoding = /\bdecoding\s*=/i.test(beforeSrc + afterSrc);
        const extraAttrs = `${hasLoading ? '' : ' loading="lazy"'}${
            hasDecoding ? '' : ' decoding="async"'
        }`;
        const normalizedTail = afterSrc.replace(/^\s*\/$/, '');
        const selfClosing = /\/\s*$/.test(fullTag) ? ' /' : '';
        const newTag = `<img${beforeSrc}src=${quote}/static/image/${fileName}${quote}${normalizedTail}${extraAttrs}${selfClosing}>`;
        updated = updated.replace(fullTag, newTag);
    }

    if (updated !== html) {
        await writeFile(htmlFile, updated);
    }
}

// 2. Re-optimize any additional emitted images in _astro/ when smaller.
const replacements = new Map<string, string>();
const astroImages = (await allFiles(path.join(outputDir, '_astro'))).filter(
    (file) => /\.(jpe?g|png|webp)$/i.test(file)
);

for (const file of astroImages) {
    const source = await readFile(file);
    const extension = path.extname(file).toLowerCase();
    const optimized = await optimizeBuffer(source, extension);
    if (optimized.length >= source.length) continue;

    const oldName = path.basename(file);
    const hash = contentHash(optimized);
    const match = oldName.match(/^(.*?)(?:\.[a-f0-9]{8})?(\.[^.]+)$/i);
    if (!match) continue;
    const newName = `${match[1]}.${hash}${match[2]}`;
    const temporary = `${file}.optimized`;
    await writeFile(temporary, optimized);
    await unlink(file);
    await rename(temporary, path.join(path.dirname(file), newName));
    replacements.set(oldName, newName);
}

if (replacements.size > 0) {
    const textFiles = (await allFiles(outputDir)).filter((file) =>
        /\.(?:html|css|js|xml|txt|json)$/i.test(file)
    );
    for (const file of textFiles) {
        const source = await readFile(file, 'utf8');
        let updated = source;
        for (const [oldName, newName] of replacements) {
            updated = updated.replaceAll(oldName, newName);
        }
        if (updated !== source) await writeFile(file, updated);
    }
}

console.log(
    `Processed ${copiedCount} article image(s); optimized ${replacements.size} of ${astroImages.length} bundled image(s).`
);
