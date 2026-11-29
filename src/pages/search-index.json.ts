import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

function toSnippet(body: string): string {
    return body
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[#>*_`[\]()!-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140);
}

export const GET: APIRoute = async () => {
    const posts = (await getCollection('articles')).sort(
        (a, b) => b.data.date.getTime() - a.data.date.getTime()
    );

    const payload = posts.map((post) => ({
        title: post.data.title,
        route: `/article/${post.id}.html`,
        date: post.data.date.toISOString().slice(0, 10),
        tags: post.data.tags,
        snippet: toSnippet(post.body ?? ''),
    }));

    return new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
};
