// Готова автентифікація. Студент не переписує login/JWT.
import type { RequestHandler } from 'express';
import type { AuthDependencies, Actor } from './types';
import { ApiError } from './api-error';
export function makeRequireAuth(deps: AuthDependencies): RequestHandler {
    return async (req, res, next) => {
        let id: number;
        try {
            const match = /^Bearer ([^ ]+)$/.exec(req.headers.authorization ?? '');
            if (!match)
                throw new Error('Missing bearer');
            id = deps.verifyAccessToken(match[1]).id;
        }
        catch {
            res.set('WWW-Authenticate', 'Bearer');
            next(new ApiError(401, 'UNAUTHENTICATED'));
            return;
        }
        try {
            const user = await deps.users.findById(id);
            if (!user) {
                res.set('WWW-Authenticate', 'Bearer');
                next(new ApiError(401, 'UNAUTHENTICATED'));
                return;
            }
            const actor: Actor = { id: user.id, role: user.role };
            req.user = actor;
            next();
        }
        catch (error) {
            next(error);
        }
    };
}
