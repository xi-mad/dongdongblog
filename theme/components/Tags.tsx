import { tags } from 'virtual-post-tags';
import { useStore } from '../hooks/useStore';

const Tags = () => {
    const { currentTag, setCurrentTag } = useStore();
    const handleTagClick = (tag: string) => {
        setCurrentTag(currentTag === tag ? null : tag);
    };

    return (
        <section className="tag-panel" aria-label="按标签筛选记录">
            <h3>主题</h3>
            <div className="tag-list">
                {tags.map((tag) => (
                    <button
                        key={tag.name}
                        onClick={() => handleTagClick(tag.name)}
                        type="button"
                        className={currentTag === tag.name ? 'is-active' : ''}
                    >
                        {tag.name} ({tag.count})
                    </button>
                ))}
            </div>
        </section>
    );
};

export default Tags;
