import { describe, expect, test } from 'bun:test';
import { remarkCleanArticle } from './remark-clean-article';

describe('remarkCleanArticle', () => {
    test('strips leading h1 and empty spacer headings while preserving real headings', () => {
        const tree = {
            type: 'root',
            children: [
                {
                    type: 'heading',
                    depth: 1,
                    children: [{ type: 'text', value: 'Article Title' }],
                },
                {
                    type: 'heading',
                    depth: 3,
                    children: [],
                },
                {
                    type: 'paragraph',
                    children: [{ type: 'text', value: 'Body text.' }],
                },
                {
                    type: 'heading',
                    depth: 2,
                    children: [{ type: 'text', value: 'Section One' }],
                },
            ],
        };

        const vfile = {
            path: '/repo/article/20260120-Recommend-System/index.mdx',
            data: {
                astro: {
                    frontmatter: { layout: 'article', title: 'Article Title' },
                },
            },
        };
        remarkCleanArticle()(tree, vfile);

        expect(tree.children).toHaveLength(2);
        expect(tree.children[0].type).toBe('paragraph');
        expect(tree.children[1].type).toBe('heading');
        expect(tree.children[1].depth).toBe(2);
        expect(vfile.data.astro.frontmatter.layout).toBeUndefined();
    });

    test('preserves leading h1 for non-article files while still dropping empty headings', () => {
        const tree = {
            type: 'root',
            children: [
                {
                    type: 'heading',
                    depth: 1,
                    children: [{ type: 'text', value: 'Page Title' }],
                },
                {
                    type: 'heading',
                    depth: 3,
                    children: [{ type: 'text', value: '   ' }],
                },
            ],
        };

        remarkCleanArticle()(tree, { path: '/repo/src/pages/about.md' });

        expect(tree.children).toHaveLength(1);
        expect(tree.children[0].depth).toBe(1);
    });
});
