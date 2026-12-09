// Навмисний локальний вивід короткоживучих НАВЧАЛЬНИХ токенів для HTTP-клієнта.
// JWT_SECRET не друкується. Повний токен у здачі замініть на <JWT>.
import { config } from 'dotenv';
import { makeTokenHelpers } from '../src/tokens';
config({ path: '.env.local' });
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32)
    throw new Error('Run npm run setup');
const tokens = makeTokenHelpers(secret);
console.log('Expires in 15 minutes. Generate again if 401 after expiry.');
console.log('@ownerToken = ' + tokens.issueAccessToken(2));
console.log('@otherToken = ' + tokens.issueAccessToken(3));
console.log('@adminToken = ' + tokens.issueAccessToken(1));
