export interface WebsiteStats {
    site_uv: number;
    page_pv: number;
    version: number;
    site_pv: number;
}

export type StatsFetcher = (pathname: string) => Promise<WebsiteStats>;

const EMPTY_STATS: WebsiteStats = {
    site_uv: 0,
    page_pv: 0,
    version: 0,
    site_pv: 0,
};

let jsonpCounter = 0;

/** Load Busuanzi page stats via native JSONP without extra dependencies. */
export const defaultBusuanziFetcher: StatsFetcher = () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
        return Promise.resolve({ ...EMPTY_STATS });
    }
    return new Promise((resolve) => {
        const callbackName = `__busuanzi_cb_${++jsonpCounter}`;
        const win = window as unknown as Record<string, unknown>;
        const script = document.createElement('script');
        let settled = false;

        const cleanup = () => {
            delete win[callbackName];
            script.remove();
        };

        const finish = (stats: WebsiteStats) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            cleanup();
            resolve(stats);
        };

        const timer = setTimeout(() => finish({ ...EMPTY_STATS }), 5000);

        win[callbackName] = (data: Partial<WebsiteStats> | undefined) => {
            finish({
                site_uv: data?.site_uv || 0,
                page_pv: data?.page_pv || 0,
                version: data?.version || 0,
                site_pv: data?.site_pv || 0,
            });
        };

        script.src = `https://busuanzi.ibruce.info/busuanzi?jsonpCallback=${callbackName}`;
        script.async = true;
        script.onerror = () => finish({ ...EMPTY_STATS });
        document.head.appendChild(script);
    });
};

export class BusuanziClient {
    private lastPathname = '';
    private waitPromise: Promise<WebsiteStats>;
    private websiteData: WebsiteStats = { ...EMPTY_STATS };
    private fetcher: StatsFetcher;

    constructor(fetcher: StatsFetcher = defaultBusuanziFetcher) {
        this.fetcher = fetcher;
        this.waitPromise = Promise.resolve(this.websiteData);
    }

    async getStats(pathname: string): Promise<WebsiteStats> {
        if (pathname !== this.lastPathname) {
            this.lastPathname = pathname;
            this.waitPromise = this.fetcher(pathname)
                .then((data) => {
                    this.websiteData.site_uv = data.site_uv || 0;
                    this.websiteData.page_pv = data.page_pv || 0;
                    this.websiteData.version = data.version || 0;
                    this.websiteData.site_pv = data.site_pv || 0;
                    return this.websiteData;
                })
                .catch(() => this.websiteData);
        }
        await this.waitPromise;
        return this.websiteData;
    }
}

let globalClient: BusuanziClient | null = null;
export const getGlobalBusuanziClient = (): BusuanziClient => {
    if (!globalClient) {
        globalClient = new BusuanziClient(defaultBusuanziFetcher);
    }
    return globalClient;
};
