/**
 * Utility for handling API requests with timeouts and proper error handling
 */

export interface RequestOptions {
    timeout?: number;
    retries?: number;
    retryDelay?: number;
}

export class RequestTimeoutError extends Error {
    constructor(timeout: number) {
        super(`Request timed out after ${timeout}ms`);
        this.name = 'RequestTimeoutError';
    }
}

/**
 * Adds a timeout to a fetch request using AbortController
 */
export async function fetchWithTimeout(
    input: RequestInfo | URL,
    init?: RequestInit & { timeout?: number }
): Promise<Response> {
    const { timeout = 30000, ...fetchOptions } = init || {};

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(input, {
            ...fetchOptions,
            signal: controller.signal,
        });
        return response;
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            throw new RequestTimeoutError(timeout);
        }
        throw error;
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Wrapper for API route handlers that adds timeout protection
 */
export function withTimeout<Args extends unknown[], Result>(
    handler: (...args: Args) => Promise<Result>,
    timeoutMs: number = 30000
): (...args: Args) => Promise<Result> {
    return async (...args: Args): Promise<Result> => {
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new RequestTimeoutError(timeoutMs));
            }, timeoutMs);
        });

        try {
            return await Promise.race([handler(...args), timeoutPromise]);
        } finally {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        }
    };
}
