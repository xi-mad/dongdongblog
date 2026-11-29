import { glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';

const articles = defineCollection({
    loader: glob({
        pattern: '**/*.{md,mdx}',
        base: './article',
        // Preserve exact directory casing so URLs match legacy paths on case-sensitive hosts.
        generateId: ({ entry }) =>
            entry.replace(/\/index\.mdx?$/, '').replace(/\.mdx?$/, ''),
    }),
    schema: z.object({
        layout: z.string().optional(),
        title: z.string(),
        date: z.coerce.date(),
        tags: z.array(z.string()).default([]),
        categories: z.array(z.string()).default([]),
    }),
});

export const collections = { articles };
