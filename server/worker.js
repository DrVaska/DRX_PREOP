// Test server of preop.drx.ge: keeps the forms finished by testers and shows them to the clinician.
// PUT    /records/<uuid>  a tester's browser saves its own form (again after a correction)
// GET    /records         the clinician's panel reads the forms, newest first
// PUT    /records/<uuid>/notes  the clinician's own entries for a form (scores, card number, reviewed): only the changed ones come
// DELETE /records/<uuid>  the clinician removes one: only its id and the time stay, so that an older copy does not bring it back
// Everything but the first needs the secret PANEL_CODE (wrangler secret put PANEL_CODE). Fictional patients only.
const MAX_BYTES = 400_000; // one form with a signature is 8-15 KB
const MAX_RECORDS = 2000;
const LIST = 200;
const DELETED = '{}'; // in place of the form
const signed = data => `COALESCE(json_extract(${data}, '$.signature.signedUtc'), '')`; // forms signed before v0.92 have no such time
const UUID = /^\/records\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(\/notes)?$/;

const digest = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
async function sameCode(given, wanted) {
  const [a, b] = await Promise.all([digest(given), digest(wanted)]);
  return a.reduce((diff, x, i) => diff | (x ^ b[i]), 0) === 0;
}

const isObject = x => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
function over(old, change) {
  const out = isObject(old) ? { ...old } : {};
  for (const k of Object.keys(change)) out[k] = isObject(change[k]) ? over(out[k], change[k]) : change[k];
  return out;
}

export default {
  async fetch(request, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.SITE,
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin'
    };
    const reply = (status, body = {}) => Response.json(body, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.headers.get('Origin') !== env.SITE) return reply(403);

    const { pathname } = new URL(request.url);
    const [, id, notes] = UUID.exec(pathname) || [];
    const ip = request.headers.get('CF-Connecting-IP') || '';
    try {
      if (request.method === 'PUT' && id && !notes) {
        if (!(await env.SAVES.limit({ key: ip })).success) return reply(429);
        if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return reply(413);
        const text = await request.text();
        if (text.length > MAX_BYTES) return reply(413);
        let data;
        try { data = JSON.parse(text); } catch (e) { return reply(400); }
        if (!data || data.schemaVersion !== 3 || !data.patient || !data.officialAnswers) return reply(400);
        // A new form is refused when the test database is full; a correction of a saved one always passes.
        // The same form sent again (its receipt was lost) keeps its time, so it does not look new after the review.
        // The form signed last counts, not the one that arrives last: a device that was offline may send an old one.
        // MIN: a form cannot be signed after it has arrived, whatever the clock of its device says
        const now = new Date().toISOString();
        const { results } = await env.DB.prepare(
          `INSERT INTO records (id, saved_at, data) SELECT ?1, ?2, ?3
           WHERE EXISTS (SELECT 1 FROM records WHERE id = ?1) OR (SELECT COUNT(*) FROM records) < ?4
           ON CONFLICT (id) DO UPDATE SET saved_at = CASE WHEN data = excluded.data THEN saved_at ELSE excluded.saved_at END, data = excluded.data
           WHERE ${signed('excluded.data')} >= CASE WHEN records.data = '${DELETED}' THEN records.saved_at ELSE MIN(${signed('records.data')}, records.saved_at) END
           RETURNING saved_at`
        ).bind(id, now, text, MAX_RECORDS).all();
        if (results.length) return reply(200, { savedAt: results[0].saved_at });
        // An older form needs no second sending. It gets a time of its own, so the next refresh of that device brings the newer one
        const { results: [newer] } = await env.DB.prepare('SELECT 1 FROM records WHERE id = ?').bind(id).all();
        return newer ? reply(200, { savedAt: now }) : reply(507);
      }

      if ((request.method === 'GET' && pathname === '/records') || (request.method === 'DELETE' && id && !notes) || (request.method === 'PUT' && notes)) {
        if (!(await env.LOGINS.limit({ key: ip })).success) return reply(429);
        const given = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
        if (!env.PANEL_CODE || !(await sameCode(given, env.PANEL_CODE))) return reply(401);
        if (notes) {
          const text = await request.text();
          if (text.length > MAX_BYTES) return reply(413);
          let change;
          try { change = JSON.parse(text); } catch (e) { return reply(400); }
          if (!change || !isObject(change.clinician)) return reply(400);
          // The changed entries go over the saved ones; once more if another device has saved in between
          for (let i = 0; i < 5; i++) {
            const { results: [old] } = await env.DB.prepare('SELECT notes, notes_at FROM records WHERE id = ? AND data <> ?').bind(id, DELETED).all();
            if (!old) return reply(404);
            const notesAt = new Date().toISOString();
            const { meta } = await env.DB.prepare('UPDATE records SET notes = ?2, notes_at = ?3 WHERE id = ?1 AND notes IS ?4 AND data <> ?5')
              .bind(id, JSON.stringify(over(JSON.parse(old.notes), change)), notesAt, old.notes, DELETED).run();
            if (meta.changes) return reply(200, { notesAt, before: old.notes_at || '' });
          }
          return reply(500);
        }
        if (id) {
          await env.DB.prepare('UPDATE records SET data = ?2, saved_at = ?3, notes = NULL, notes_at = NULL WHERE id = ?1').bind(id, DELETED, new Date().toISOString()).run();
          return reply(200);
        }
        const { results } = await env.DB.prepare('SELECT id, saved_at, data, notes, notes_at FROM records WHERE data <> ? ORDER BY saved_at DESC LIMIT ?').bind(DELETED, LIST).all();
        return reply(200, { all: results.length < LIST, records: results.map(r => ({ id: r.id, savedAt: r.saved_at, data: JSON.parse(r.data), notes: r.notes ? JSON.parse(r.notes) : null, notesAt: r.notes_at || '' })) });
      }
      return reply(404);
    } catch (e) {
      console.error(e.message); // never the form itself
      return reply(500);
    }
  }
};
