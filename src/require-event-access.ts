// Готове правило ПР12. Не входить у студентські TODO цієї роботи.
import type { RequestHandler } from 'express';
import type { AppDependencies } from './types';
import { ApiError } from './api-error';
import { parseEventId } from './parse-event';
import { canEditEvent } from './can-edit-event';
export function makeRequireEventAccess(deps: AppDependencies): RequestHandler {
    return async (req, res, next) => {
        try {
            if (!req.user)
                throw new ApiError(401, 'UNAUTHENTICATED');
            const event = await deps.events.findById(parseEventId(req.params.id));
            if (!event)
                throw new ApiError(404, 'EVENT_NOT_FOUND');
            if (!canEditEvent(req.user, event))
                throw new ApiError(403, 'FORBIDDEN');
            res.locals.event = event;
            next();
        }
        catch (error) {
            next(error);
        }
    };
}
