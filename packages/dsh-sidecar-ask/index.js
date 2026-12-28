/**
 * Host half of @inkai/dsh-sidecar-ask.
 *
 * DSH 0.4 removed the `origin: 'side'` option from the public session/fork
 * Remote. This Host half exposes a small owner-only HTTP endpoint that calls
 * the Session Controller's Host `forkSession` with a side-conversation plan
 * (`origin: 'side'`, `parentSession: source`). The child stays out of the
 * workspace session list, and the Client opens it in the right-sidebar chat
 * tab, like the built-in side chat.
 */

export const name = 'sidecar-ask';

const BASE_PATH = '/api/ink-sidecar-ask';
const MAX_BODY_BYTES = 16 * 1024;

function sendJson(res, statusCode, payload) {
  if (res.writableEnded || res.destroyed) return;
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(body);
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(val);
    };
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        finish(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) {
        finish(null, {});
        return;
      }
      try {
        finish(null, JSON.parse(text));
      } catch {
        finish(new Error('Invalid JSON body'));
      }
    });
    req.on('error', (err) => finish(err));
  });
}

export function apply(ctx) {
  ctx.inject(['webServer', 'sessionController'], (wctx) => {
    wctx.effect(
      () =>
        wctx.webServer.register({
          kind: 'exact',
          auth: 'required',
          path: `${BASE_PATH}/fork`,
          handler: async (req, res, peer) => {
            if (peer?.principal?.kind !== 'owner') {
              sendJson(res, 403, { ok: false, code: 'forbidden', message: 'Owner access required' });
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('allow', 'POST');
              res.setHeader('content-type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, code: 'method-not-allowed', message: 'Use POST' }));
              return;
            }
            try {
              const body = await readJsonBody(req);
              const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
              if (!sessionId) {
                sendJson(res, 400, { ok: false, code: 'gateway/bad-request', message: 'sessionId is required' });
                return;
              }
              const value = await wctx.sessionController.forkSession(sessionId, (source) => {
                const origin = source?.header?.origin;
                if (origin === 'subagent' || origin === 'side') {
                  throw Object.assign(
                    new Error('this conversation cannot be the source of a side conversation'),
                    { code: 'gateway/bad-request' },
                  );
                }
                return {
                  cut: { kind: 'latest-completed-turn' },
                  meta: { origin: 'side', parentSession: sessionId },
                };
              });
              sendJson(res, 200, { ok: true, sessionId: value.sessionId });
            } catch (err) {
              sendJson(res, 400, {
                ok: false,
                code: err && typeof err.code === 'string' ? err.code : '',
                message: err instanceof Error ? err.message : String(err),
              });
            }
          },
        }),
      'sidecar-ask: fork route',
    );
  });
}
