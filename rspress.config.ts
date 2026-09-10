import * as path from 'node:path';
import { defineConfig } from 'rspress/config';
import { ArticlePlugin } from './plugins/article-plugin/ArticlePlugin';
import { readingInfoPlugin } from './plugins/reading-info-plugin/ReadingInfoPlugin';
import { siteConfig } from './site.config';
export default defineConfig({
    base: '/',
    root: path.join(__dirname, 'docs'),
    title: siteConfig.title,
    logo: '/icon.png',
    logoText: siteConfig.title,
    icon: '/icon.png',
    globalStyles: path.join(__dirname, 'styles/index.css'),
    plugins: [
        ArticlePlugin({
            postsDir: siteConfig.articlesDir,
        }),
        readingInfoPlugin(),
    ],

    themeConfig: {
        nav: [
            {
                text: '归档',
                link: '/article/archives',
            },
            { text: '关于', link: '/about' },
        ],
    },
});
