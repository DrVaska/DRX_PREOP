// server/worker.js on an in-memory SQLite in place of D1. Fictional records only, nothing goes to the network.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../server/worker.js';

const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8'));
const DB = { prepare: sql => ({ bind: (...args) => {
  const params = /\?1/.test(sql) ? [Object.fromEntries(args.map((v, i) => [i + 1, v]))] : args;
  return { run: () => ({ meta: db.prepare(sql).run(...params) }), all: () => ({ results: db.prepare(sql).all(...params) }) };
} }) };
const free = { limit: () => ({ success: true }) };
const env = { SITE: 'https://preop.drx.ge', DB, SAVES: free, LOGINS: free, PANEL_CODE: 'test' };
const call = async (method, path, body) => {
  const res = await worker.fetch(new Request('https://preop-api.drx.ge' + path, { method, body: body && JSON.stringify(body), headers: { Origin: env.SITE, Authorization: 'Bearer test' } }), env);
  return { status: res.status, ...(await res.json()) };
};
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const at = minutes => new Date(Date.now() + minutes * 60000).toISOString();
const form = (age, signedUtc) => ({ schemaVersion: 3, patient: { age }, officialAnswers: {}, signature: signedUtc ? { signedUtc } : {} });
const send = (n, age, signedUtc) => call('PUT', '/records/' + id(n), form(age, signedUtc));
const held = async n => (await call('GET', '/records')).records.find(r => r.id === id(n));
const pause = () => new Promise(done => setTimeout(done, 5));

// A device that was offline sends an older form: the one signed last stays, with the clinician's entries
await send(1, 66, at(-60));
await send(1, 70, at(-10));
await call('PUT', `/records/${id(1)}/notes`, { clinician: { capMi: true } });
const newer = await held(1);
await pause();
const late = await send(1, 69, at(-30));
assert.equal(late.status, 200);
assert.notEqual(late.savedAt, newer.savedAt, 'the late device must see that the server holds another version');
assert.deepEqual(await held(1), newer);
await send(1, 71, at(-5));
assert.equal((await held(1)).data.patient.age, 71);

// The same form twice keeps its time
const twice = form(50, at(-3));
const first = await call('PUT', '/records/' + id(2), twice);
await pause();
assert.equal((await call('PUT', '/records/' + id(2), twice)).savedAt, first.savedAt);

// Deleted: gone from the list, no entries accepted, an older copy does not return, a form signed afterwards does, without the old entries
await call('PUT', `/records/${id(2)}/notes`, { clinician: { capMi: true } });
assert.equal((await call('DELETE', '/records/' + id(2))).status, 200);
assert.equal(await held(2), undefined);
assert.equal((await call('PUT', `/records/${id(2)}/notes`, { clinician: {} })).status, 404);
assert.equal((await send(2, 51, at(-1))).status, 200);
assert.equal((await send(2, 51)).status, 200);
assert.equal(await held(2), undefined);
assert.equal(db.prepare('SELECT data FROM records WHERE id = ?').get(id(2)).data, '{}');
await pause();
await send(2, 52, at(0));
assert.deepEqual([(await held(2)).data.patient.age, (await held(2)).notes], [52, null]);

// Forms signed before v0.92 have no such time: the last one to arrive counts, as before; one signed since then wins over them
await send(3, 40);
await send(3, 41);
assert.equal((await held(3)).data.patient.age, 41);
await send(3, 42, at(-20));
await send(3, 43);
assert.equal((await held(3)).data.patient.age, 42);

// A clock that runs a day ahead does not lock the form
await send(4, 60, at(1440));
await pause();
await send(4, 61, at(0));
assert.equal((await held(4)).data.patient.age, 61);

// A full database refuses a new form, not a correction
const fill = db.prepare('INSERT INTO records (id, saved_at, data) VALUES (?, ?, ?)');
for (let n = 100; db.prepare('SELECT COUNT(*) AS n FROM records').get().n < 2000; n++) fill.run(id(n), at(-9000), JSON.stringify(form(30)));
assert.equal((await send(5, 30, at(0))).status, 507);
await pause();
assert.equal((await send(4, 62, at(0))).status, 200);
assert.equal((await held(4)).data.patient.age, 62);

console.log('SERVER_TEST: OK');
