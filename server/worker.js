// Test server of preop.drx.ge: keeps the forms finished by testers and shows them to the clinician.
// PUT    /records/<uuid>  a tester's browser saves its own form (again after a correction)
// GET    /records         the clinician's panel reads the forms, newest first
// PUT    /records/<uuid>/notes  the clinician's own entries for a form (scores, card number, reviewed)
// DELETE /records/<uuid>  the clinician removes one
// Everything but the first needs the secret PANEL_CODE (wrangler secret put PANEL_CODE). Fictional patients only.
const MAX_BYTES = 400_000; // one form with a signature is 8-15 KB
const MAX_RECORDS = 2000;
const LIST = 200;
const UUID = /^\/records\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(\/notes)?$/;

const digest = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
async function sameCode(given, wanted) {
  const [a, b] = await Promise.all([digest(given), digest(wanted)]);
  return a.reduce((diff, x, i) => diff | (x ^ b[i]), 0) === 0;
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
        const savedAt = new Date().toISOString();
        // A new form is refused when the test database is full; a correction of a saved one always passes
        const { meta } = await env.DB.prepare(
          `INSERT INTO records (id, saved_at, data) SELECT ?1, ?2, ?3
           WHERE EXISTS (SELECT 1 FROM records WHERE id = ?1) OR (SELECT COUNT(*) FROM records) < ?4
           ON CONFLICT (id) DO UPDATE SET saved_at = excluded.saved_at, data = excluded.data`
        ).bind(id, savedAt, text, MAX_RECORDS).run();
        return meta.changes ? reply(200, { savedAt }) : reply(507);
      }

      if ((request.method === 'GET' && pathname === '/records') || (request.method === 'DELETE' && id && !notes) || (request.method === 'PUT' && notes)) {
        if (!(await env.LOGINS.limit({ key: ip })).success) return reply(429);
        const given = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
        if (!env.PANEL_CODE || !(await sameCode(given, env.PANEL_CODE))) return reply(401);
        if (notes) {
          const text = await request.text();
          if (text.length > MAX_BYTES) return reply(413);
          try { if (!JSON.parse(text).clinician) return reply(400); } catch (e) { return reply(400); }
          const notesAt = new Date().toISOString();
          const { meta } = await env.DB.prepare('UPDATE records SET notes = ?2, notes_at = ?3 WHERE id = ?1').bind(id, text, notesAt).run();
          return meta.changes ? reply(200, { notesAt }) : reply(404);
        }
        if (id) {
          await env.DB.prepare('DELETE FROM records WHERE id = ?').bind(id).run();
          return reply(200);
        }
        const { results } = await env.DB.prepare('SELECT id, saved_at, data, notes, notes_at FROM records ORDER BY saved_at DESC LIMIT ?').bind(LIST).all();
        return reply(200, { records: results.map(r => ({ id: r.id, savedAt: r.saved_at, data: JSON.parse(r.data), notes: r.notes ? JSON.parse(r.notes) : null, notesAt: r.notes_at || '' })) });
      }
      return reply(404);
    } catch (e) {
      console.error(e.message); // never the form itself
      return reply(500);
    }
  }
};
