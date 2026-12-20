// Cloudflare helper for the game's music and intro video. Cloudflare's static file hosting always sends the whole
// file, but iPhone Safari plays <audio>/<video> only from servers that can send a piece of a file ("Range"
// requests, answered with 206). wrangler.jsonc routes only /music/* and the intro video here; everything else is
// served straight from the static files and never runs this code.
export default {
  async fetch(req, env) {
    const res = await env.ASSETS.fetch(req);
    const range = req.headers.get('Range');
    if (res.status !== 200) return res;
    if (!range) { const h = new Headers(res.headers); h.set('Accept-Ranges', 'bytes'); return new Response(res.body, { status: 200, headers: h }); }
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (m[1] === '' && m[2] === '')) return res;
    const buf = await res.arrayBuffer(), size = buf.byteLength;
    let start, end;
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    const h = new Headers(res.headers);
    h.set('Content-Range', `bytes ${start}-${end}/${size}`); h.set('Content-Length', String(end - start + 1)); h.set('Accept-Ranges', 'bytes');
    return new Response(buf.slice(start, end + 1), { status: 206, headers: h });
  },
};
