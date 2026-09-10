import '@rspress/shared';

declare module '@rspress/shared' {
    interface PageIndexInfo {
        readingTime?: string | number;
        words?: string | number;
    }
}
