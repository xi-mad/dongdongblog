const POSTS_PER_PAGE = 8;

interface HomeState {
    tag: string | null;
    page: number;
}

const reducedMotionMedia = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
);

function readState(): HomeState {
    const params = new URLSearchParams(window.location.search);
    const rawPage = Number.parseInt(params.get('page') ?? '1', 10);
    return {
        tag: params.get('tag'),
        page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    };
}

function writeState(next: HomeState, scrollToTop: boolean) {
    const url = new URL(window.location.href);
    if (next.tag) url.searchParams.set('tag', next.tag);
    else url.searchParams.delete('tag');
    if (next.page > 1) url.searchParams.set('page', String(next.page));
    else url.searchParams.delete('page');
    window.history.pushState(null, '', url);
    render();
    if (scrollToTop) {
        window.scrollTo({
            top: 0,
            behavior: reducedMotionMedia.matches ? 'auto' : 'smooth',
        });
    }
}

function createPageButton(
    label: string,
    page: number,
    options: { disabled?: boolean; current?: boolean } = {}
): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (options.disabled) button.disabled = true;
    if (options.current) {
        button.className = 'is-current';
        button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', () => {
        const current = readState();
        writeState({ tag: current.tag, page }, true);
    });
    return button;
}

function render() {
    const rows = Array.from(
        document.querySelectorAll<HTMLElement>('.post-row')
    );
    const tagButtons = Array.from(
        document.querySelectorAll<HTMLButtonElement>('.tag-filter')
    );
    const pagination = document.getElementById('pagination');
    const empty = document.getElementById('post-empty');
    const filterStatus = document.getElementById('filter-status');
    const filterStatusText = document.getElementById('filter-status-text');
    if (!pagination || !empty) return;

    const { tag, page } = readState();

    for (const button of tagButtons) {
        const buttonTag = button.dataset.tag || null;
        const active = buttonTag === tag;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
    }

    const matched: HTMLElement[] = [];
    for (const row of rows) {
        const tags = JSON.parse(row.dataset.tags ?? '[]') as string[];
        if (!tag || tags.includes(tag)) {
            matched.push(row);
        } else {
            row.hidden = true;
        }
    }

    if (filterStatus && filterStatusText) {
        if (tag) {
            filterStatusText.textContent = `当前筛选：#${tag}（共 ${matched.length} 篇）`;
            filterStatus.hidden = false;
        } else {
            filterStatus.hidden = true;
        }
    }

    const totalPages = Math.max(1, Math.ceil(matched.length / POSTS_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * POSTS_PER_PAGE;
    const end = start + POSTS_PER_PAGE;

    matched.forEach((row, index) => {
        row.hidden = index < start || index >= end;
    });

    empty.hidden = matched.length > 0;

    pagination.innerHTML = '';
    if (totalPages <= 1) {
        pagination.hidden = true;
        return;
    }

    pagination.hidden = false;
    pagination.appendChild(
        createPageButton('上一页', safePage - 1, { disabled: safePage === 1 })
    );
    for (let i = 1; i <= totalPages; i++) {
        pagination.appendChild(
            createPageButton(String(i), i, { current: i === safePage })
        );
    }
    pagination.appendChild(
        createPageButton('下一页', safePage + 1, {
            disabled: safePage === totalPages,
        })
    );
}

for (const button of document.querySelectorAll<HTMLButtonElement>(
    '.tag-filter'
)) {
    button.addEventListener('click', () => {
        const clickedTag = button.dataset.tag || null;
        const current = readState();
        const nextTag = current.tag === clickedTag ? null : clickedTag;
        writeState({ tag: nextTag, page: 1 }, false);
    });
}

for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '[data-tag-link]'
)) {
    link.addEventListener('click', (event) => {
        event.preventDefault();
        const clickedTag = link.dataset.tagLink || null;
        writeState({ tag: clickedTag, page: 1 }, true);
    });
}

for (const resetId of ['filter-reset', 'empty-reset']) {
    const resetBtn = document.getElementById(resetId);
    resetBtn?.addEventListener('click', () => {
        writeState({ tag: null, page: 1 }, false);
    });
}

window.addEventListener('popstate', render);
render();

export {};
