import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../src/app';
import { makeDemoDependencies } from '../src/dependencies';
import { isPng } from '../src/is-png';
import { makeMaterialsRepository } from '../src/materials.repository';
async function main() {
    const dir = await mkdtemp(join(tmpdir(), 'campushub-pr13-check-'));
    let server: ReturnType<ReturnType<typeof createApp>['listen']> | undefined;
    try {
        const secret = randomBytes(48).toString('hex');
        const deps = await makeDemoDependencies(secret, dir);
        deps.logger = () => { };
        const valid = await readFile(resolve(__dirname, '../fixtures/valid.png'));
        const big = await readFile(resolve(__dirname, '../fixtures/too-large.png'));
        const fake = await readFile(resolve(__dirname, '../fixtures/spoofed.png'));
        const boundary = await readFile(resolve(__dirname, '../fixtures/boundary.png'));
        assert.equal(valid.length, 69);
        assert.ok(big.length > 1048576);
        assert.equal(boundary.length, 1048576);
        assert.equal(isPng(valid), true);
        assert.equal(isPng(fake), false);
        assert.equal(isPng(Buffer.alloc(7)), false);
        let saveCalls = 0;
        const save = deps.materials.savePng.bind(deps.materials);
        deps.materials.savePng = async (id, buffer) => { saveCalls++; return save(id, buffer); };
        const owner = deps.issueAccessToken(2), other = deps.issueAccessToken(3), admin = deps.issueAccessToken(1);
        server = createApp(deps).listen(0, '127.0.0.1');
        await once(server, 'listening');
        const address = server.address();
        if (!address || typeof address === 'string')
            throw new Error('No port');
        const base = `http://127.0.0.1:${address.port}`;
        const headers = (token?: string): Record<string, string> => token ? { Authorization: 'Bearer ' + token } : {};
        async function upload(bytes: Buffer | undefined, options: {
            token?: string;
            event?: number;
            name?: string;
            field?: string;
            type?: string;
            extraFile?: boolean;
            extraField?: boolean;
        } = {}) {
            const form = new FormData();
            if (bytes !== undefined)
                form.append(options.field ?? 'file', new Blob([new Uint8Array(bytes)], { type: options.type ?? 'image/png' }), options.name ?? 'poster.png');
            if (options.extraFile)
                form.append('file', new Blob([new Uint8Array(valid)], { type: 'image/png' }), 'second.png');
            if (options.extraField)
                form.append('title', 'Not allowed');
            const response = await fetch(base + '/events/' + (options.event ?? 1) + '/materials', { method: 'POST', headers: headers(options.token), body: form });
            return { status: response.status, body: await response.json() };
        }
        async function snapshot() { return { files: (await readdir(dir)).sort(), rows: await deps.materials.listByEvent(1), rows2: await deps.materials.listByEvent(2), saveCalls }; }
        const ok = await upload(valid, { token: owner });
        assert.equal(ok.status, 201, 'B13-2: controller must return 201');
        assert.deepEqual(Object.keys(ok.body).sort(), ['id', 'size', 'type'], 'Return only public metadata');
        assert.match(ok.body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        assert.equal(ok.body.size, valid.length);
        assert.equal(ok.body.type, 'image/png');
        assert.deepEqual(await readFile(join(dir, ok.body.id + '.png')), valid);
        assert.equal((await stat(join(dir, ok.body.id + '.png'))).size, 69);
        const afterOk = await snapshot();
        const tooLarge = await upload(big, { token: owner });
        assert.equal(tooLarge.status, 413, 'B13-1: enforce 1 MiB in Multer');
        assert.deepEqual(tooLarge.body, { code: 'FILE_TOO_LARGE' });
        assert.deepEqual(await snapshot(), afterOk);
        const spoof = await upload(fake, { token: owner, type: 'image/png', name: 'spoofed.png' });
        assert.equal(spoof.status, 415);
        assert.deepEqual(spoof.body, { code: 'UNSUPPORTED_MEDIA_TYPE' });
        assert.deepEqual(await snapshot(), afterOk);
        console.log('PASS: valid PNG 201; oversized PNG 413; spoofed MIME/name 415; rejected uploads never call save');
        const exact = await upload(boundary, { token: owner, name: 'boundary.png' });
        assert.equal(exact.status, 201, 'Exactly 1 MiB is allowed');
        assert.equal(exact.body.size, 1048576);
        const over = Buffer.concat([boundary, Buffer.from([0])]);
        const beforeOver = await snapshot();
        assert.equal((await upload(over, { token: owner })).status, 413);
        assert.deepEqual(await snapshot(), beforeOver);
        const again = await upload(valid, { token: owner, name: 'poster.png' });
        assert.equal(again.status, 201);
        assert.notEqual(again.body.id, ok.body.id);
        assert.deepEqual(await readFile(join(dir, ok.body.id + '.png')), valid);
        const hostile = await upload(valid, { token: owner, name: '../../escape.txt', type: 'text/plain' });
        assert.equal(hostile.status, 201);
        assert.equal(hostile.body.type, 'image/png');
        const rows = await deps.materials.listByEvent(1);
        for (const row of rows)
            assert.equal(row.storedName, row.id + '.png');
        assert.deepEqual((await readdir(dir)).sort(), rows.map(row => row.storedName).sort());
        const list = await fetch(base + '/events/1/materials', { headers: headers(owner) });
        assert.equal(list.status, 200);
        const data = await list.json();
        for (const row of data.materials)
            assert.deepEqual(Object.keys(row).sort(), ['id', 'size', 'type']);
        console.log('PASS: inclusive 1 MiB boundary; +1 byte rejected; generated names; repeated filename does not overwrite; public metadata only');
        const beforeBad = await snapshot();
        assert.equal((await upload(undefined, { token: owner })).status, 400);
        assert.equal((await upload(Buffer.alloc(0), { token: owner, name: 'empty.png' })).status, 415);
        assert.equal((await upload(valid, { token: owner, field: 'image' })).status, 400);
        assert.equal((await upload(valid, { token: owner, extraFile: true })).status, 400);
        assert.equal((await upload(valid, { token: owner, extraField: true })).status, 400);
        assert.equal((await upload(valid)).status, 401);
        assert.equal((await upload(valid, { token: other })).status, 403);
        assert.equal((await upload(valid, { token: owner, event: 999 })).status, 404);
        const json = await fetch(base + '/events/1/materials', { method: 'POST', headers: { ...headers(owner), 'Content-Type': 'application/json' }, body: '{}' });
        assert.equal(json.status, 415);
        const broken = await fetch(base + '/events/1/materials', { method: 'POST', headers: { ...headers(owner), 'Content-Type': 'multipart/form-data' }, body: 'broken' });
        assert.equal(broken.status, 400);
        assert.deepEqual(await snapshot(), beforeBad);
        assert.equal((await upload(valid, { token: admin })).status, 201);
        assert.equal((await upload(valid, { token: other, event: 2 })).status, 201);
        const beforeFailure = await snapshot(), realSave = deps.materials.savePng;
        deps.materials.savePng = async () => { throw new Error('private path must not leak'); };
        const failure = await upload(valid, { token: owner });
        assert.equal(failure.status, 500);
        assert.deepEqual(failure.body, { code: 'INTERNAL_ERROR' });
        assert.deepEqual(await snapshot(), beforeFailure);
        deps.materials.savePng = realSave;
        // Ready storage failure: target is a regular file, so mkdir cannot create a directory.
        const blocked = join(dir, 'blocked');
        await writeFile(blocked, 'fixture');
        const brokenStore = makeMaterialsRepository(blocked);
        await assert.rejects(brokenStore.savePng(1, valid));
        assert.deepEqual(await brokenStore.listByEvent(1), []);
        console.log('PASS: missing/empty/wrong/two files; auth 401/403/404; ADMIN; storage 500 without path leak');
    }
    finally {
        if (server)
            await new Promise<void>((resolve, reject) => server!.close(e => e ? reject(e) : resolve()));
        await rm(dir, { recursive: true, force: true });
    }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Check failed'); process.exitCode = 1; });
