// Готова перевірка підпису, строку, issuer та audience. Не студентський TODO.
import jwt from 'jsonwebtoken';
export function makeTokenHelpers(secret: string) {
    if (secret.length < 32)
        throw new Error('Run npm run setup');
    return {
        issueAccessToken: (userId: number) => jwt.sign({}, secret, {
            algorithm: 'HS256', subject: String(userId), issuer: 'campushub-pr13', audience: 'campushub-local', expiresIn: 900
        }),
        verifyAccessToken: (token: string) => {
            const data = jwt.verify(token, secret, { algorithms: ['HS256'], issuer: 'campushub-pr13', audience: 'campushub-local' });
            if (typeof data === 'string' || typeof data.sub !== 'string' || !/^[1-9]\d*$/.test(data.sub) || !Number.isSafeInteger(Number(data.sub)))
                throw new Error('Invalid subject');
            return { id: Number(data.sub) };
        }
    };
}
