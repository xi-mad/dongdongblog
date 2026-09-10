import dayjs from 'dayjs';
import { usePageData } from 'rspress/runtime';
import { Post, posts } from 'virtual-post-data';
import { useStore } from '../hooks/useStore';
import Pagination from './Pagination';

const POSTS_PER_PAGE = 5;

const Main = () => {
    const { siteData } = usePageData();
    const { base } = siteData;
    const sitePath = (path: string) =>
        `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
    const { currentTag, currentPage, setCurrentPage } = useStore();

    // 先过滤标签，再排序
    const filteredPosts = currentTag
        ? (posts as Post[]).filter((post: Post) =>
              post.tags?.includes(currentTag)
          )
        : posts;

    const sortedPosts = [...filteredPosts].sort(
        (a: Post, b: Post) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf()
    );

    // 计算总页数
    const totalPages = Math.ceil(sortedPosts.length / POSTS_PER_PAGE);

    // 获取当前页的文章
    const currentPosts = sortedPosts.slice(
        (currentPage - 1) * POSTS_PER_PAGE,
        currentPage * POSTS_PER_PAGE
    );
    return (
        <div className="blog-shell">
            <header className="home-hero">
                <p className="eyebrow">DONGDONG</p>
                <h1>
                    {currentTag
                        ? `关于「${currentTag}」的文章`
                        : '生活里的片刻记录'}
                </h1>
                <p className="hero-copy">
                    写下路过的城市、想法和日常。
                </p>
                <div className="hero-links">
                    <a href={sitePath('/article/archives')}>
                        浏览全部文章 <span>↗</span>
                    </a>
                    <a href={sitePath('/about')}>
                        关于我 <span>↗</span>
                    </a>
                </div>
            </header>

            <div className="section-heading">
                <span>最近写作</span>
                <span className="section-count">
                    {sortedPosts.length} 篇文章
                </span>
            </div>

            <div className="post-list">
                {currentPosts.map((post: Post) => (
                    <article key={post.route} className="post-card">
                        <div className="post-meta">
                            <time className="post-date">
                                {dayjs(post.date).format('YYYY-MM-DD')}
                            </time>
                            {post.tags && post.tags.length > 0 && (
                                <div className="post-tags">
                                    {post.tags.map((tag: string) => (
                                        <span key={tag} className="post-tag">
                                            # {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                        <h2 className="post-title">
                            <a href={sitePath(post.route)}>
                                {post.title}
                            </a>
                        </h2>
                        {/* {post.excerpt && (
                            <p className="text-gray-600 line-clamp-2 text-sm">
                                {post.excerpt}
                            </p>
                        )} */}
                    </article>
                ))}
            </div>

            {totalPages > 1 && (
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                />
            )}
        </div>
    );
};

export default Main;
