import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { ArticleCatalog } from './article-catalog';

const TEST_DIR_NAME = 'temp-test-articles';
const TEST_DIR_PATH = path.join(process.cwd(), TEST_DIR_NAME);

beforeAll(() => {
    if (fs.existsSync(TEST_DIR_PATH)) {
        fs.rmSync(TEST_DIR_PATH, { recursive: true, force: true });
    }
    fs.mkdirSync(TEST_DIR_PATH);

    fs.mkdirSync(path.join(TEST_DIR_PATH, 'PostOne'));
    fs.writeFileSync(
        path.join(TEST_DIR_PATH, 'PostOne', 'index.md'),
        `---
title: Test Post One
date: 2026-06-22 10:00:00
tags:
  - Tech
  - Coding
categories:
  - Software
---
This is the excerpt for post 1.

---

Content for post 1.
`
    );

    fs.mkdirSync(path.join(TEST_DIR_PATH, 'post2'));
    fs.writeFileSync(
        path.join(TEST_DIR_PATH, 'post2', 'index.mdx'),
        `---
title: Test Post Two
date: 2026-06-21 12:00:00
tags:
  - Life
categories:
  - General
---
This is the excerpt for post 2.

---

Content for post 2.
`
    );
});

afterAll(() => {
    if (fs.existsSync(TEST_DIR_PATH)) {
        fs.rmSync(TEST_DIR_PATH, { recursive: true, force: true });
    }
});

describe('ArticleCatalog', () => {
    test('extracts metadata, sorts posts descending, and preserves route casing', () => {
        const catalog = new ArticleCatalog({ postsDir: TEST_DIR_NAME });
        const posts = catalog.getPosts();
        const tags = catalog.getTags();

        expect(posts).toHaveLength(2);
        expect(posts[0].title).toBe('Test Post One');
        expect(posts[1].title).toBe('Test Post Two');
        expect(posts[0].route).toBe('/temp-test-articles/PostOne.html');
        expect(posts[1].route).toBe('/temp-test-articles/post2.html');
        expect(posts[0].date).toBe('2026-06-22 10:00:00');
        expect(posts[1].date).toBe('2026-06-21 12:00:00');
        expect(posts[0].tags).toEqual(['Tech', 'Coding']);
        expect(posts[0].excerpt).toContain('This is the excerpt for post 1.');

        expect(tags).toHaveLength(3);
        const techTag = tags.find((tag) => tag.name === 'Tech');
        expect(techTag?.count).toBe(1);
    });
});
