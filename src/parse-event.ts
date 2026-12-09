import { ApiError } from './api-error';
import type { EventPatch } from './types';
export function parseEventId(value: string): number {
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))
        throw new ApiError(400, 'INVALID_ID');
    return Number(value);
}
export function parseEventPatch(body: unknown): EventPatch {
    if (!body || typeof body !== 'object' || Array.isArray(body))
        throw new ApiError(400, 'INVALID_INPUT');
    const input = body as Record<string, unknown>;
    if (Object.keys(input).length !== 1 || typeof input.title !== 'string' || input.title.trim().length < 3 || input.title.trim().length > 80)
        throw new ApiError(400, 'INVALID_INPUT');
    return { title: input.title.trim() };
}
