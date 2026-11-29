interface SearchEntry {
    title: string;
    route: string;
    date: string;
    tags: string[];
    snippet: string;
}

const META_SELECTOR = 'meta[name="color-scheme"]';
const STORAGE_KEY = 'color-scheme';
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

function getColorSchemeMeta(): HTMLMetaElement | null {
    return document.querySelector<HTMLMetaElement>(META_SELECTOR);
}

function getRenderedScheme(): 'light' | 'dark' {
    const content = getColorSchemeMeta()?.content;
    if (content === 'light' || content === 'dark') return content;
    return darkMedia.matches ? 'dark' : 'light';
}

function applyScheme(value: 'light' | 'dark' | 'light dark') {
    const meta = getColorSchemeMeta();
    if (meta) meta.content = value;
}

function initThemeToggle() {
    const button = document.querySelector<HTMLButtonElement>(
        '[data-theme-toggle]'
    );
    if (!button) return;

    button.addEventListener('click', () => {
        const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
        const system = darkMedia.matches ? 'dark' : 'light';

        if (target === system) {
            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch {
                // Storage might be unavailable in restricted contexts.
            }
            applyScheme('light dark');
            return;
        }

        try {
            localStorage.setItem(STORAGE_KEY, target);
        } catch {
            // Apply scheme in-memory even if persistence fails.
        }
        applyScheme(target);
    });

    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY) return;
        const value = event.newValue;
        applyScheme(
            value === 'light' || value === 'dark' ? value : 'light dark'
        );
    });
}

function initHeaderAutoHide() {
    if (CSS.supports('container-type', 'scroll-state')) return;
    const header = document.getElementById('site-header');
    if (!header) return;

    let lastY = window.scrollY;
    window.addEventListener(
        'scroll',
        () => {
            const maxScroll =
                document.documentElement.scrollHeight - window.innerHeight;
            const y = Math.max(0, Math.min(window.scrollY, maxScroll));
            if (y === lastY) return;
            header.classList.toggle(
                'is-hidden',
                y > lastY && y > header.offsetHeight
            );
            lastY = y;
        },
        { passive: true }
    );
}

function initSearchDialog() {
    const dialog = document.getElementById('search-dialog') as
        | (HTMLDialogElement & { closedBy?: string })
        | null;
    const openBtn =
        document.querySelector<HTMLButtonElement>('[data-search-open]');
    const closeBtn = document.getElementById('search-close');
    const input = document.getElementById(
        'search-input'
    ) as HTMLInputElement | null;
    const list = document.getElementById('search-results');
    const empty = document.getElementById('search-empty');
    if (!dialog || !openBtn || !closeBtn || !input || !list || !empty) return;

    let entries: SearchEntry[] | null = null;

    const loadIndex = async () => {
        if (entries) return entries;
        try {
            const res = await fetch('/search-index.json');
            entries = (await res.json()) as SearchEntry[];
        } catch {
            entries = [];
        }
        return entries;
    };

    const renderResults = (query: string, data: SearchEntry[]) => {
        const keyword = query.trim().toLowerCase();
        list.innerHTML = '';

        if (!keyword) {
            list.hidden = true;
            empty.hidden = false;
            empty.textContent = '输入关键词即可检索全部文章。';
            return;
        }

        const matched = data.filter(
            (item) =>
                item.title.toLowerCase().includes(keyword) ||
                item.tags.some((t) => t.toLowerCase().includes(keyword)) ||
                item.snippet.toLowerCase().includes(keyword)
        );

        if (matched.length === 0) {
            list.hidden = true;
            empty.hidden = false;
            empty.textContent = '没有找到匹配的文章。';
            return;
        }

        empty.hidden = true;
        list.hidden = false;

        for (const item of matched.slice(0, 12)) {
            const li = document.createElement('li');
            const anchor = document.createElement('a');
            anchor.href = item.route;

            const title = document.createElement('span');
            title.className = 'search-result-title';
            title.textContent = item.title;

            const meta = document.createElement('span');
            meta.className = 'search-result-meta';
            meta.textContent = [
                item.date,
                ...item.tags.map((t) => `#${t}`),
            ].join(' · ');

            anchor.append(title, meta);
            li.appendChild(anchor);
            list.appendChild(li);
        }
    };

    const openSearch = async () => {
        if (!dialog.open) dialog.showModal();
        input.focus();
        const data = await loadIndex();
        renderResults(input.value, data);
    };

    openBtn.addEventListener('click', () => {
        void openSearch();
    });

    closeBtn.addEventListener('click', () => dialog.close());

    input.addEventListener('input', async () => {
        const data = await loadIndex();
        renderResults(input.value, data);
    });

    document.addEventListener('keydown', (event) => {
        if (
            (event.metaKey || event.ctrlKey) &&
            event.key.toLowerCase() === 'k'
        ) {
            event.preventDefault();
            if (dialog.open) dialog.close();
            else void openSearch();
        }
    });

    // Fallback for browsers without closedby="any" support (e.g. Safari).
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const rect = dialog.getBoundingClientRect();
            const inBox =
                rect.top <= event.clientY &&
                event.clientY <= rect.top + rect.height &&
                rect.left <= event.clientX &&
                event.clientX <= rect.left + rect.width;
            if (!inBox) dialog.close();
        });
    }
}

initThemeToggle();
initHeaderAutoHide();
initSearchDialog();
