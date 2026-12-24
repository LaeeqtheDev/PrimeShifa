import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import { httpAction } from './_generated/server';
import { MAX_FILE_BYTES, sniffMime } from './staffRules';

/**
 * Staff documents (ID cards, licences) go in and out here instead of through storage links:
 * a storage link works for anyone who has it, forever. These endpoints check who is asking every time.
 */
const http = httpRouter();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, x-staff-key, authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};
const reply = (status: number, code: string) =>
  new Response(JSON.stringify({ code }), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const preflight = httpAction(async () => new Response(null, { status: 204, headers: cors }));

http.route({
  path: '/staff/upload',
  method: 'POST',
  handler: httpAction(async (ctx, req) => {
    const key = req.headers.get('x-staff-key') ?? '';
    const type = new URL(req.url).searchParams.get('type') ?? '';
    const allowed = await ctx.runQuery(internal.staff.uploadAllowed, { key, type });
    if (allowed !== 'ok') return reply(allowed === 'link' ? 403 : 409, allowed);

    if (Number(req.headers.get('content-length') ?? 0) > MAX_FILE_BYTES) return reply(413, 'big');
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.byteLength === 0) return reply(400, 'empty');
    if (bytes.byteLength > MAX_FILE_BYTES) return reply(413, 'big');
    const mime = sniffMime(bytes);
    if (!mime) return reply(415, 'format');

    const storageId = await ctx.storage.store(new Blob([bytes], { type: mime }));
    const saved = await ctx.runMutation(internal.staff.saveUpload, { key, type, storageId, mime, size: bytes.byteLength });
    if (!saved) {
      await ctx.storage.delete(storageId);
      return reply(409, 'type');
    }
    return reply(200, 'ok');
  }),
});
http.route({ path: '/staff/upload', method: 'OPTIONS', handler: preflight });

http.route({
  path: '/staff/doc',
  method: 'GET',
  handler: httpAction(async (ctx, req) => {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
    const id = new URL(req.url).searchParams.get('id') ?? '';
    const doc = await ctx.runQuery(internal.staff.docForAdmin, { token, id });
    if (!doc) return reply(403, 'denied');
    const file = await ctx.storage.get(doc.storageId);
    if (!file) return reply(404, 'gone');
    return new Response(file, {
      headers: { ...cors, 'Content-Type': doc.mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' },
    });
  }),
});
http.route({ path: '/staff/doc', method: 'OPTIONS', handler: preflight });

export default http;
