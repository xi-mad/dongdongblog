import fs from 'node:fs';
import path from 'node:path';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import matter from 'gray-matter';

dayjs.extend(utc);

export interface PostInfo {
    title: string;
    route: string;
    path: string;
    date: string;
    categories: string[];
    tags: string[];
    excerpt: string;
}

export interface PostTag {
    name: string;
    count: number;
    posts: PostInfo[];
}

export interface PostCategory {
    name: string;
    count: number;
    children: PostCategory[];
    posts: PostInfo[];
}

export interface ArticleCatalogOptions {
    postsDir: string;
    rootDir?: string;
}

function markdownFiles(folderPath: string): string[] {
    const files: string[] = [];
    for (const item of fs.readdirSync(folderPath, { withFileTypes: true })) {
        const itemPath = path.join(folderPath, item.name);
        if (item.isDirectory()) files.push(...markdownFiles(itemPath));
        else if (item.isFile() && /\.mdx?$/.test(item.name))
            files.push(itemPath);
    }
    return files;
}

function stringList(value: unknown): string[] {
    return Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : [];
}

export class ArticleCatalog {
    private readonly posts: PostInfo[];
    private readonly categories = new Map<string, PostCategory>();
    private readonly tags = new Map<string, PostTag>();

    constructor(options: ArticleCatalogOptions) {
        const rootDir = options.rootDir ?? process.cwd();
        const articlesDir = path.resolve(rootDir, options.postsDir);
        this.posts = fs.existsSync(articlesDir)
            ? markdownFiles(articlesDir).map((file) =>
                  this.parsePost(file, rootDir)
              )
            : [];
        this.posts.sort(
            (a, b) => dayjs.utc(b.date).valueOf() - dayjs.utc(a.date).valueOf()
        );
        this.assertUniqueRoutes();
        for (const post of this.posts) {
            this.updateCategories(post);
            this.updateTags(post);
        }
    }

    private parsePost(filePath: string, rootDir: string): PostInfo {
        const content = fs.readFileSync(filePath, 'utf8');
        const { data, excerpt } = matter(content, { excerpt: true });
        if (typeof data.title !== 'string' || !data.title.trim()) {
            throw new Error(`Article is missing a title: ${filePath}`);
        }
        if (!data.date || !dayjs.utc(data.date).isValid()) {
            throw new Error(`Article has an invalid date: ${filePath}`);
        }
        const relativePath = path.relative(rootDir, filePath);
        const directory = path.dirname(relativePath).split(path.sep).join('/');
        return {
            title: data.title.trim(),
            route: `/${directory}.html`,
            path: filePath,
            date: dayjs.utc(data.date).format('YYYY-MM-DD HH:mm:ss'),
            categories: stringList(data.categories),
            tags: stringList(data.tags),
            excerpt: excerpt?.trim() ?? '',
        };
    }

    private assertUniqueRoutes() {
        const routes = new Set<string>();
        for (const post of this.posts) {
            if (routes.has(post.route))
                throw new Error(`Duplicate article route: ${post.route}`);
            routes.add(post.route);
        }
    }

    private updateCategories(post: PostInfo) {
        for (const name of post.categories) {
            const category = this.categories.get(name) ?? {
                name,
                count: 0,
                children: [],
                posts: [],
            };
            category.count += 1;
            category.posts.push(post);
            this.categories.set(name, category);
        }
    }

    private updateTags(post: PostInfo) {
        for (const name of post.tags) {
            const tag = this.tags.get(name) ?? { name, count: 0, posts: [] };
            tag.count += 1;
            tag.posts.push(post);
            this.tags.set(name, tag);
        }
    }

    getPosts(): readonly PostInfo[] {
        return this.posts;
    }
    getCategories(): readonly PostCategory[] {
        return [...this.categories.values()];
    }
    getTags(): readonly PostTag[] {
        return [...this.tags.values()];
    }
}
