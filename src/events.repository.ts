import type { EventRecord, EventsRepository } from './types';
import { ApiError } from './api-error';
// Автономні fixtures у пам'яті. Перезапуск відновлює початкові події.
export function makeEventsRepository(): EventsRepository {
    const rows: EventRecord[] = [
        { id: 1, title: 'Web workshop', ownerId: 2 },
        { id: 2, title: 'API study group', ownerId: 3 }
    ];
    return {
        async findById(id) { const event = rows.find(e => e.id === id); return event ? { ...event } : null; },
        async list() { return rows.map(e => ({ ...e })); },
        async updateTitle(id, title) {
            const event = rows.find(e => e.id === id);
            if (!event)
                throw new ApiError(404, 'EVENT_NOT_FOUND');
            event.title = title;
            return { ...event };
        }
    };
}
