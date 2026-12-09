import { config } from 'dotenv';
import { createApp } from './app';
import { makeDemoDependencies } from './dependencies';
config({ path: '.env.local' });
async function main() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32)
        throw new Error('Run npm run setup');
    const deps = await makeDemoDependencies(secret);
    createApp(deps).listen(3013, '127.0.0.1', () => console.log('CampusHub PR13: http://127.0.0.1:3013'));
}
main().catch(() => { console.error('Startup failed. Check setup and port 3013.'); process.exitCode = 1; });
