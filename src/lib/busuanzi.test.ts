import { describe, expect, test } from 'bun:test';
import { BusuanziClient } from './busuanzi';

describe('BusuanziClient', () => {
    test('fetches and caches page views per pathname', async () => {
        let callCount = 0;
        const mockFetcher = async () => {
            callCount++;
            return {
                site_uv: 10,
                page_pv: callCount * 100,
                version: 1,
                site_pv: 1000,
            };
        };

        const client = new BusuanziClient(mockFetcher);

        const stats1 = await client.getStats('/home');
        expect(stats1.page_pv).toBe(100);
        expect(callCount).toBe(1);

        const stats2 = await client.getStats('/home');
        expect(stats2.page_pv).toBe(100);
        expect(callCount).toBe(1);

        const stats3 = await client.getStats('/about');
        expect(stats3.page_pv).toBe(200);
        expect(callCount).toBe(2);
    });

    test('deduplicates parallel calls for the same pathname', async () => {
        let callCount = 0;
        const mockFetcher = async () => {
            callCount++;
            await new Promise((resolve) => setTimeout(resolve, 30));
            return {
                site_uv: 10,
                page_pv: 500,
                version: 1,
                site_pv: 1000,
            };
        };

        const client = new BusuanziClient(mockFetcher);
        const [stats1, stats2] = await Promise.all([
            client.getStats('/parallel'),
            client.getStats('/parallel'),
        ]);

        expect(stats1.page_pv).toBe(500);
        expect(stats2.page_pv).toBe(500);
        expect(callCount).toBe(1);
    });
});
