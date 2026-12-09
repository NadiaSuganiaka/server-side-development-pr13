import type { RequestHandler } from 'express';
import type { AuthDependencies } from './types';
import { parseLoginInput } from './parse-login';
import { authenticate } from './authenticate';
import { toPublicUser } from './to-public-user';
import { ApiError } from './api-error';
export function makeLoginController(deps: AuthDependencies): RequestHandler {
    return async (req, res, next) => {
        try {
            const input = parseLoginInput(req.body);
            const user = await authenticate(input, deps);
            // Випуск токена вже готовий і відбувається лише після успіху.
            const accessToken = deps.issueAccessToken(user.id);
            deps.logger('LOGIN_OK', res.locals.requestId);
            res.status(200).json({ accessToken, tokenType: 'Bearer', expiresIn: 900, user: toPublicUser(user) });
        }
        catch (e) {
            if (e instanceof ApiError && [401, 404].includes(e.status))
                deps.logger('LOGIN_DENIED', res.locals.requestId);
            next(e);
        }
    };
}
