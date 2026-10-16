import dayjs from 'dayjs';
import { usePageData } from 'rspress/runtime';
import { posts } from 'virtual-post-data';

interface PostInfo {
    title: string;
    route: string;
    date: string;
}

interface YearGroup {
    year: string;
    posts: PostInfo[];
}

const Archives = () => {
    const { siteData } = usePageData();
    const { base } = siteData;
    const sitePath = (path: string) =>
        `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

    // 按年份分组
    const groupedPosts = posts.reduce((groups: YearGroup[], post) => {
        const year = dayjs(post.date).format('YYYY');
        const existingGroup = groups.find((g) => g.year === year);

        if (existingGroup) {
            existingGroup.posts.push(post);
        } else {
            groups.push({ year, posts: [post] });
        }

        return groups;
    }, []);

    // 对年份组和组内文章进行排序
    groupedPosts.sort((a, b) => parseInt(b.year) - parseInt(a.year));
    for (const group of groupedPosts) {
        group.posts.sort(
            (a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf()
        );
    }

    return (
        <div className="page-shell">
            <p className="eyebrow">ARCHIVE</p>
            <h1 className="page-title">归档</h1>
            <p className="page-intro">
                沿时间的轨迹，重拾那些被写下的瞬间与思绪。
            </p>
            {groupedPosts.map((group) => (
                <div key={group.year} className="archive-year">
                    <h2>{group.year}</h2>
                    <ul>
                        {group.posts.map((post) => (
                            <li key={post.route}>
                                <span className="archive-date">
                                    {dayjs(post.date).format('YYYY-MM-DD')}
                                </span>
                                <a
                                    href={sitePath(post.route)}
                                    className="archive-link"
                                >
                                    {post.title}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
};

export default Archives;
