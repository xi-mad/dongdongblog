import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import { siteConfig } from './site.config';
import { remarkCleanArticle } from './src/lib/remark-clean-article';

export default defineConfig({
    site: siteConfig.url,
    outDir: './doc_build',
    build: {
        format: 'file',
    },
    integrations: [mdx()],
    markdown: {
        remarkPlugins: [remarkCleanArticle],
        shikiConfig: {
            themes: {
                light: 'github-light',
                dark: 'github-dark',
            },
            defaultColor: false,
        },
    },
});
