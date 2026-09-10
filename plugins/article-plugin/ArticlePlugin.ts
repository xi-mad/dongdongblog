import type { AdditionalPage, RspressPlugin } from '@rspress/shared';
import {
    ArticleCatalog,
    type ArticleCatalogOptions,
} from '../../content/article-catalog';

export type {
    PostCategory,
    PostInfo,
    PostTag,
} from '../../content/article-catalog';

export function ArticlePlugin(options: ArticleCatalogOptions): RspressPlugin {
    const catalog = new ArticleCatalog(options);
    return {
        name: 'article-plugin',
        addPages() {
            return catalog.getPosts().map<AdditionalPage>((post) => ({
                routePath: post.route,
                filepath: post.path,
            }));
        },
        addRuntimeModules() {
            return {
                'virtual-post-data': `export const posts = ${JSON.stringify(
                    catalog.getPosts()
                )}`,
                'virtual-post-tags': `export const tags = ${JSON.stringify(
                    catalog.getTags()
                )}`,
            };
        },
    };
}
