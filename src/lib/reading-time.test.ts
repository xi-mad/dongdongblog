import { describe, expect, test } from 'bun:test';
import { ReadingTimeEstimator } from './reading-time';

describe('ReadingTimeEstimator', () => {
    test('calculates reading time for pure English content', () => {
        const text = 'word '.repeat(160);
        const result = ReadingTimeEstimator.estimate(text);
        expect(result.readTime).toBe(1);
        expect(result.words).toBe(160);
    });

    test('calculates reading time for pure Chinese content', () => {
        const text = '你'.repeat(350);
        const result = ReadingTimeEstimator.estimate(text);
        expect(result.readTime).toBe(1);
        expect(result.words).toBe(350);
    });

    test('handles mixed content correctly', () => {
        const text = 'Hello 你好 123';
        const result = ReadingTimeEstimator.estimate(text);
        expect(result.words).toBe(4);
        expect(result.readTime).toBe('1');
    });

    test('formats large word counts with k', () => {
        const text = '你'.repeat(1200);
        const result = ReadingTimeEstimator.estimate(text);
        expect(result.words).toBe('1.2k');
    });
});
