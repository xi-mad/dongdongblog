import { readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const imageDir = path.join(process.cwd(), 'doc_build/static/image');
const entries = await readdir(imageDir, { withFileTypes: true }).catch(
    () => []
);
const images = entries
    .filter(
        (entry) => entry.isFile() && /\.(jpe?g|png|webp)$/i.test(entry.name)
    )
    .map((entry) => path.join(imageDir, entry.name));

await Promise.all(
    images.map(async (file) => {
        const extension = path.extname(file).toLowerCase();
        const pipeline = sharp(file).resize({
            width: 1800,
            height: 1800,
            fit: 'inside',
            withoutEnlargement: true,
        });
        if (extension === '.png') {
            await pipeline
                .png({ compressionLevel: 9 })
                .toFile(`${file}.optimized`);
        } else if (extension === '.webp') {
            await pipeline.webp({ quality: 82 }).toFile(`${file}.optimized`);
        } else {
            await pipeline
                .jpeg({ quality: 82, progressive: true, mozjpeg: true })
                .toFile(`${file}.optimized`);
        }
        const optimized = Bun.file(`${file}.optimized`);
        if ((await optimized.size) < (await Bun.file(file).size)) {
            await Bun.write(file, optimized);
        }
        await unlink(`${file}.optimized`);
    })
);

console.log(`Optimized ${images.length} built images.`);
