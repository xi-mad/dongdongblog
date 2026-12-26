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
const reducedMotionMedia = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
);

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

let supportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
    if (supportsDisplayTransition !== undefined) {
        return supportsDisplayTransition;
    }
    if (
        !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
        !document.body
    ) {
        return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText =
        'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
    return (
        Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
        canTransitionDisplay()
    );
}

async function closeTopLayerDialog(dialog: HTMLDialogElement) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((resolve) => setTimeout(resolve, 600)),
            ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
    }
    dialog.close();
}

function initSearchDialog() {
    const dialog = document.getElementById('search-dialog') as
        | (HTMLDialogElement & { closedBy?: string })
        | null;
    const openBtns = Array.from(
        document.querySelectorAll<HTMLButtonElement>('[data-search-open]')
    );
    const closeBtn = document.getElementById('search-close');
    const input = document.getElementById(
        'search-input'
    ) as HTMLInputElement | null;
    const list = document.getElementById('search-results');
    const empty = document.getElementById('search-empty');
    const status = document.getElementById('search-status');
    if (
        !dialog ||
        openBtns.length === 0 ||
        !closeBtn ||
        !input ||
        !list ||
        !empty
    ) {
        return;
    }

    let entries: SearchEntry[] | null = null;
    let selectedIndex = -1;

    const updateSelection = (nextIndex: number) => {
        const links = Array.from(list.querySelectorAll<HTMLAnchorElement>('a'));
        if (links.length === 0) {
            selectedIndex = -1;
            return;
        }
        selectedIndex = ((nextIndex % links.length) + links.length) % links.length;
        links.forEach((link, idx) => {
            const isSelected = idx === selectedIndex;
            link.classList.toggle('is-selected', isSelected);
            if (isSelected) {
                link.scrollIntoView({ block: 'nearest' });
            }
        });
    };

    const loadIndex = async () => {
        if (entries) return entries;
        if (status) {
            status.textContent = '正在加载文章索引…';
            status.hidden = false;
        }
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
        selectedIndex = -1;

        if (!keyword) {
            list.hidden = true;
            if (status) status.hidden = true;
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
            if (status) {
                status.textContent = `未找到包含「${query.trim()}」的文章`;
                status.hidden = false;
            }
            empty.hidden = false;
            empty.textContent = '没有找到匹配的文章，试试换一个关键词。';
            return;
        }

        empty.hidden = true;
        list.hidden = false;

        const visible = matched.slice(0, 12);
        if (status) {
            status.textContent =
                matched.length > visible.length
                    ? `找到 ${matched.length} 篇匹配文章，显示前 ${visible.length} 篇`
                    : `找到 ${matched.length} 篇匹配文章`;
            status.hidden = false;
        }

        for (const [idx, item] of visible.entries()) {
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

            anchor.addEventListener('mouseenter', () => {
                updateSelection(idx);
            });

            anchor.append(title, meta);
            li.appendChild(anchor);
            list.appendChild(li);
        }

        updateSelection(0);
    };

    const openSearch = async () => {
        dialog.removeAttribute('data-closing');
        if (!dialog.open) dialog.showModal();
        input.focus();
        input.select();
        const data = await loadIndex();
        renderResults(input.value, data);
    };

    for (const btn of openBtns) {
        btn.addEventListener('click', () => {
            void openSearch();
        });
    }

    closeBtn.addEventListener('click', () => {
        void closeTopLayerDialog(dialog);
    });

    dialog.addEventListener('cancel', (event) => {
        if (supportsTopLayerExit()) return;
        event.preventDefault();
        void closeTopLayerDialog(dialog);
    });

    input.addEventListener('input', async () => {
        const data = await loadIndex();
        renderResults(input.value, data);
    });

    input.addEventListener('keydown', (event) => {
        if (list.hidden) return;
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            updateSelection(selectedIndex + 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            updateSelection(selectedIndex - 1);
        } else if (event.key === 'Enter' && selectedIndex >= 0) {
            const links = list.querySelectorAll<HTMLAnchorElement>('a');
            const target = links[selectedIndex];
            if (target) {
                event.preventDefault();
                window.location.href = target.href;
            }
        }
    });

    document.addEventListener('keydown', (event) => {
        if (
            (event.metaKey || event.ctrlKey) &&
            event.key.toLowerCase() === 'k'
        ) {
            event.preventDefault();
            if (dialog.open) void closeTopLayerDialog(dialog);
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
            if (!inBox) void closeTopLayerDialog(dialog);
        });
    }
}

function initCodeCopy() {
    const blocks = document.querySelectorAll<HTMLPreElement>('.prose pre');
    for (const pre of blocks) {
        if (pre.parentElement?.classList.contains('code-block-wrap')) continue;
        const wrap = document.createElement('div');
        wrap.className = 'code-block-wrap';
        pre.parentNode?.insertBefore(wrap, pre);
        wrap.appendChild(pre);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'code-copy-btn';
        button.textContent = '复制';
        button.setAttribute('aria-label', '复制代码');

        let timer: number | undefined;
        button.addEventListener('click', async () => {
            const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
            try {
                await navigator.clipboard.writeText(code);
                button.textContent = '已复制';
                button.dataset.copied = 'true';
                window.clearTimeout(timer);
                timer = window.setTimeout(() => {
                    button.textContent = '复制';
                    button.removeAttribute('data-copied');
                }, 1800);
            } catch {
                button.textContent = '复制失败';
                window.clearTimeout(timer);
                timer = window.setTimeout(() => {
                    button.textContent = '复制';
                }, 1800);
            }
        });

        wrap.appendChild(button);
    }
}

function initTocHighlight() {
    const links = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')
    );
    if (links.length === 0 || !('IntersectionObserver' in window)) return;

    const pairs = links
        .map((link) => {
            const slug = link.dataset.tocLink;
            const heading = slug ? document.getElementById(slug) : null;
            return heading ? { link, heading } : null;
        })
        .filter(
            (item): item is { link: HTMLAnchorElement; heading: HTMLElement } =>
                item !== null
        );

    if (pairs.length === 0) return;

    const setActive = (activeLink: HTMLAnchorElement) => {
        for (const { link } of pairs) {
            link.classList.toggle('is-active', link === activeLink);
        }
    };

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const match = pairs.find((p) => p.heading === entry.target);
                    if (match) setActive(match.link);
                    break;
                }
            }
        },
        { rootMargin: '-80px 0px -70% 0px', threshold: 0 }
    );

    for (const { heading } of pairs) {
        observer.observe(heading);
    }
}

function initBackToTop() {
    const button = document.getElementById('back-to-top');
    if (!button) return;

    const syncVisibility = () => {
        button.classList.toggle('is-visible', window.scrollY > 420);
    };

    window.addEventListener('scroll', syncVisibility, { passive: true });
    syncVisibility();

    button.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: reducedMotionMedia.matches ? 'auto' : 'smooth',
        });
    });
}

initThemeToggle();
initHeaderAutoHide();
initSearchDialog();
initCodeCopy();
initTocHighlight();
initBackToTop();

export {};
