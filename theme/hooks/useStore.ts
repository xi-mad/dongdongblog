import { useSyncExternalStore } from 'react';

interface BlogState {
    currentTag: string | null;
    currentPage: number;
}

const listeners = new Set<() => void>();
const serverState: BlogState = { currentTag: null, currentPage: 1 };
let cachedSearch: string | null = null;
let cachedState = serverState;

function readState(): BlogState {
    if (typeof window === 'undefined') return serverState;
    if (window.location.search === cachedSearch) return cachedState;
    cachedSearch = window.location.search;
    const params = new URLSearchParams(cachedSearch);
    const page = Number.parseInt(params.get('page') ?? '1', 10);
    cachedState = {
        currentTag: params.get('tag'),
        currentPage: Number.isFinite(page) && page > 0 ? page : 1,
    };
    return cachedState;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    if (typeof window !== 'undefined')
        window.addEventListener('popstate', listener);
    return () => {
        listeners.delete(listener);
        if (typeof window !== 'undefined')
            window.removeEventListener('popstate', listener);
    };
}

function updateUrl(update: Partial<BlogState>) {
    const next = { ...readState(), ...update };
    const url = new URL(window.location.href);
    if (next.currentTag) url.searchParams.set('tag', next.currentTag);
    else url.searchParams.delete('tag');
    if (next.currentPage > 1)
        url.searchParams.set('page', String(next.currentPage));
    else url.searchParams.delete('page');
    window.history.pushState(null, '', url);
    cachedSearch = null;
    for (const listener of listeners) listener();
}

export function useStore() {
    const state = useSyncExternalStore(subscribe, readState, () => serverState);
    return {
        ...state,
        setCurrentTag: (tag: string | null) =>
            updateUrl({ currentTag: tag, currentPage: 1 }),
        setCurrentPage: (page: number) => {
            updateUrl({ currentPage: page });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },
    };
}
