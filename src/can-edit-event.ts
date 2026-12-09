import type { Actor, EventRecord } from './types';
export function canEditEvent(actor: Actor, event: EventRecord): boolean {
    return actor.id === event.ownerId || actor.role === 'ADMIN';
}
