import { createHash } from 'node:crypto';
import { readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const outputDir = path.join(process.cwd(), 'doc_build');
const imageDir = path.join(outputDir, 'static/image');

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

const replacements = new Map<string, string>();
const images = (await allFiles(imageDir)).filter((file) =>
    /\.(jpe?g|png|webp)$/i.test(file)
);

for (const file of images) {
    const source = await readFile(file);
    const extension = path.extname(file).toLowerCase();
    let pipeline = sharp(source).resize({
        width: 1800,
        height: 1800,
        fit: 'inside',
        withoutEnlargement: true,
    });
    if (extension === '.png') pipeline = pipeline.png({ compressionLevel: 9 });
    else if (extension === '.webp') pipeline = pipeline.webp({ quality: 82 });
    else
        pipeline = pipeline.jpeg({
            quality: 82,
            progressive: true,
            mozjpeg: true,
        });
    const optimized = await pipeline.toBuffer();
    if (optimized.length >= source.length) continue;

    const oldName = path.basename(file);
    const hash = createHash('sha256')
        .update(optimized)
        .digest('hex')
        .slice(0, 8);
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
        for (const [oldName, newName] of replacements)
            updated = updated.replaceAll(oldName, newName);
        if (updated !== source) await writeFile(file, updated);
    }
}

console.log(`Optimized ${replacements.size} of ${images.length} built images.`);
