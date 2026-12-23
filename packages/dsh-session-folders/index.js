/**
 * Host half of @inkai/dsh-session-folders:
 * Persists per-workspace secondary folders and session-to-folder assignments
 * in DSH's durable KV storage, exposes authenticated REST + SSE endpoints for
 * the Web/Desktop client, and registers the `session_folders` agent tool.
 */

import { randomBytes } from 'node:crypto';

export const name = 'session-folders';
export const inject = [];

const BASE_PATH = '/api/ink-session-folders';
const STORAGE_UNIT_NAME = 'ink_session_folders';
const MAX_BODY_BYTES = 64 * 1024;
const SSE_PING_INTERVAL_MS = 25_000;
const VALID_COLORS = new Set(['blue', 'emerald', 'amber', 'rose', 'violet', 'slate']);

function sanitizeColor(value) {
  return typeof value === 'string' && VALID_COLORS.has(value) ? value : 'blue';
}

function sanitizeName(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 80);
}

function sanitizeId(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 128);
}

function generateFolderId() {
  return `fld_${randomBytes(6).toString('hex')}`;
}

function normalizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const folders = [];
  const seenIds = new Set();
  if (Array.isArray(src.folders)) {
    for (const item of src.folders) {
      if (!item || typeof item !== 'object') continue;
      const id = sanitizeId(item.id);
      const workspaceId = sanitizeId(item.workspaceId);
      const folderName = sanitizeName(item.name);
      if (!id || !workspaceId || !folderName || seenIds.has(id)) continue;
      seenIds.add(id);
      folders.push({
        id,
        workspaceId,
        name: folderName,
        color: sanitizeColor(item.color),
        collapsed: Boolean(item.collapsed),
        order: Number.isFinite(item.order) ? item.order : folders.length,
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
        updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now(),
      });
    }
  }
  const assignments = {};
  if (src.assignments && typeof src.assignments === 'object') {
    for (const [sid, fid] of Object.entries(src.assignments)) {
      const cleanSid = sanitizeId(sid);
      const cleanFid = sanitizeId(fid);
      if (cleanSid && cleanFid && seenIds.has(cleanFid)) {
        assignments[cleanSid] = cleanFid;
      }
    }
  }
  return {
    folders,
    assignments,
    revision: Number.isFinite(src.revision) ? src.revision : 1,
    updatedAt: Number.isFinite(src.updatedAt) ? src.updatedAt : Date.now(),
  };
}

function cloneState(src) {
  return {
    folders: src.folders.map((f) => ({ ...f })),
    assignments: { ...src.assignments },
    revision: src.revision,
    updatedAt: src.updatedAt,
  };
}

function sendJson(res, statusCode, payload) {
  if (res.writableEnded || res.destroyed) return;
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(body);
}

function sendMethodNotAllowed(res, allowed) {
  if (res.writableEnded || res.destroyed) return;
  res.statusCode = 405;
  res.setHeader('allow', allowed);
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ code: 'method-not-allowed', message: `Use ${allowed}` }));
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
  let disposed = false;
  let state = {
    folders: [],
    assignments: {},
    revision: 0,
    updatedAt: Date.now(),
  };
  let kvUnit = null;
  let ensureStorage = null;
  let writeChain = Promise.resolve();
  const sseClients = new Set();

  function snapshot() {
    return cloneState(state);
  }

  function broadcastState() {
    if (sseClients.size === 0) return;
    const frame = `event: state\ndata: ${JSON.stringify(snapshot())}\n\n`;
    for (const res of [...sseClients]) {
      if (res.writableEnded || res.destroyed) {
        sseClients.delete(res);
        continue;
      }
      try {
        res.write(frame);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  async function commitState(nextState) {
    const previous = state;
    nextState.revision = (previous.revision || 0) + 1;
    nextState.updatedAt = Date.now();
    const toPersist = cloneState(nextState);
    const writeOp = writeChain
      .catch(() => {})
      .then(async () => {
        if (disposed) return;
        const unit = kvUnit || (ensureStorage ? await ensureStorage() : null);
        if (!unit || disposed) return;
        await unit.setGlobal(toPersist);
      });
    writeChain = writeOp;
    await writeOp;
    state = toPersist;
    broadcastState();
  }

  function nextOrderForWorkspace(folders, workspaceId) {
    let maxOrder = -1;
    for (const f of folders) {
      if (f.workspaceId === workspaceId && f.order > maxOrder) {
        maxOrder = f.order;
      }
    }
    return maxOrder + 1;
  }

  function validateSessionWorkspace(sessionId, targetWorkspaceId) {
    const registry = ctx.get ? ctx.get('workspaceRegistry') : undefined;
    if (!registry || typeof registry.list !== 'function') return true;
    const workspaces = registry.list();
    if (!Array.isArray(workspaces) || workspaces.length === 0) return true;
    for (const ws of workspaces) {
      const ids = Array.isArray(ws?.sessionIds) ? ws.sessionIds : [];
      if (ids.includes(sessionId)) {
        const wsId = ws.workspaceId || ws.id;
        return !wsId || wsId === targetWorkspaceId;
      }
    }
    return true;
  }

  async function createFolder({ workspaceId, name: rawName, color, sessionIds }) {
    const wsId = sanitizeId(workspaceId);
    const folderName = sanitizeName(rawName);
    if (!wsId) throw new Error('workspaceId is required');
    if (!folderName) throw new Error('Folder name cannot be empty');

    const next = cloneState(state);
    const duplicate = next.folders.find(
      (f) => f.workspaceId === wsId && f.name.toLowerCase() === folderName.toLowerCase(),
    );
    if (duplicate) throw new Error(`Folder "${folderName}" already exists in this workspace`);

    const now = Date.now();
    const folder = {
      id: generateFolderId(),
      workspaceId: wsId,
      name: folderName,
      color: sanitizeColor(color),
      collapsed: false,
      order: nextOrderForWorkspace(next.folders, wsId),
      createdAt: now,
      updatedAt: now,
    };
    next.folders.push(folder);

    if (Array.isArray(sessionIds)) {
      for (const rawSid of sessionIds) {
        const sid = sanitizeId(rawSid);
        if (!sid) continue;
        if (!validateSessionWorkspace(sid, wsId)) {
          throw new Error(`Session "${sid}" does not belong to workspace "${wsId}"`);
        }
        next.assignments[sid] = folder.id;
      }
    }
    await commitState(next);
    return folder;
  }

  async function updateFolder({ id: rawId, name: rawName, color, collapsed, direction }) {
    const id = sanitizeId(rawId);
    const next = cloneState(state);
    const target = next.folders.find((f) => f.id === id);
    if (!target) throw new Error('Folder not found');

    const now = Date.now();
    if (rawName !== undefined) {
      const folderName = sanitizeName(rawName);
      if (!folderName) throw new Error('Folder name cannot be empty');
      const duplicate = next.folders.find(
        (f) =>
          f.id !== target.id &&
          f.workspaceId === target.workspaceId &&
          f.name.toLowerCase() === folderName.toLowerCase(),
      );
      if (duplicate) throw new Error(`Folder "${folderName}" already exists in this workspace`);
      target.name = folderName;
    }
    if (color !== undefined) {
      target.color = sanitizeColor(color);
    }
    if (typeof collapsed === 'boolean') {
      target.collapsed = collapsed;
    }
    if (direction === 'up' || direction === 'down') {
      const siblings = next.folders
        .filter((f) => f.workspaceId === target.workspaceId)
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
      const idx = siblings.findIndex((f) => f.id === target.id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx >= 0 && swapIdx >= 0 && swapIdx < siblings.length) {
        const reordered = [...siblings];
        const [moved] = reordered.splice(idx, 1);
        reordered.splice(swapIdx, 0, moved);
        reordered.forEach((f, i) => {
          f.order = i;
        });
      }
    }
    target.updatedAt = now;
    await commitState(next);
    return target;
  }

  async function deleteFolder({ id: rawId }) {
    const id = sanitizeId(rawId);
    const next = cloneState(state);
    const idx = next.folders.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error('Folder not found');
    next.folders.splice(idx, 1);
    for (const [sid, fid] of Object.entries(next.assignments)) {
      if (fid === id) delete next.assignments[sid];
    }
    await commitState(next);
    return { deletedId: id };
  }

  async function assignSessions({ sessionIds, folderId: rawFolderId }) {
    if (!Array.isArray(sessionIds) || sessionIds.length === 0) {
      throw new Error('sessionIds array is required');
    }
    const next = cloneState(state);
    const folderId = rawFolderId === null || rawFolderId === '' ? null : sanitizeId(rawFolderId);
    const targetFolder = folderId !== null ? next.folders.find((f) => f.id === folderId) : null;
    if (folderId !== null && !targetFolder) {
      throw new Error('Target folder not found');
    }
    let changed = 0;
    for (const rawSid of sessionIds) {
      const sid = sanitizeId(rawSid);
      if (!sid) continue;
      if (folderId === null) {
        if (sid in next.assignments) {
          delete next.assignments[sid];
          changed += 1;
        }
      } else {
        if (!validateSessionWorkspace(sid, targetFolder.workspaceId)) {
          throw new Error(`Session "${sid}" does not belong to folder's workspace`);
        }
        if (next.assignments[sid] !== folderId) {
          next.assignments[sid] = folderId;
          changed += 1;
        }
      }
    }
    if (changed > 0) {
      await commitState(next);
    }
    return { changed, folderId };
  }

  // ---- Durable KV storage (publish unit only AFTER loadAll completes) ----
  ctx.inject(['storage'], (sctx) => {
    let closed = false;
    let openedUnit = null;
    let openingPromise = null;

    const openStorage = async () => {
      if (closed || disposed) return null;
      if (openedUnit) return openedUnit;
      if (openingPromise) return openingPromise;
      openingPromise = (async () => {
        let candidate = null;
        try {
          const names = sctx.storage.backend.names();
          for (const backendName of names) {
            const backend = sctx.storage.backend.get(backendName);
            if (!backend || !backend.kv) continue;
            candidate = await backend.kv.open({
              name: STORAGE_UNIT_NAME,
              version: 1,
              tables: [],
              hasGlobal: true,
            });
            const loaded = await candidate.loadAll();
            if (closed || disposed) {
              await candidate.close().catch(() => {});
              return null;
            }
            if (loaded && loaded.global && typeof loaded.global === 'object') {
              state = normalizeState(loaded.global);
            }
            openedUnit = candidate;
            kvUnit = candidate;
            candidate = null;
            broadcastState();
            return openedUnit;
          }
        } catch {
          if (candidate) await candidate.close().catch(() => {});
        } finally {
          openingPromise = null;
        }
        return null;
      })();
      return openingPromise;
    };

    ensureStorage = openStorage;
    void openStorage();

    sctx.effect(() => () => {
      closed = true;
      if (ensureStorage === openStorage) ensureStorage = null;
      if (kvUnit === openedUnit) kvUnit = null;
      const pending = openingPromise;
      const u = openedUnit;
      openedUnit = null;
      return (async () => {
        if (pending) {
          const resolved = await pending.catch(() => null);
          if (resolved && resolved !== u) await resolved.close().catch(() => {});
        }
        if (u) await u.close().catch(() => {});
      })();
    });
  });

  // ---- HTTP + SSE endpoints for Client UI ----
  ctx.inject(['webServer'], (wctx) => {
    const pingTimer = setInterval(() => {
      for (const res of [...sseClients]) {
        if (res.writableEnded || res.destroyed) {
          sseClients.delete(res);
          continue;
        }
        try {
          res.write(': ping\n\n');
        } catch {
          sseClients.delete(res);
        }
      }
    }, SSE_PING_INTERVAL_MS);

    wctx.effect(() => () => {
      clearInterval(pingTimer);
      for (const res of [...sseClients]) {
        try { res.end(); } catch {}
      }
      sseClients.clear();
    });

    const guardOwner = (peer, res) => {
      if (peer?.principal?.kind !== 'owner') {
        sendJson(res, 403, { code: 'forbidden', message: 'Owner access required' });
        return false;
      }
      return true;
    };

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/events`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'GET') {
            sendMethodNotAllowed(res, 'GET');
            return;
          }
          if (ensureStorage) await ensureStorage().catch(() => {});
          if (disposed || req.destroyed || res.destroyed || res.writableEnded) return;

          res.statusCode = 200;
          res.setHeader('content-type', 'text/event-stream; charset=utf-8');
          res.setHeader('cache-control', 'no-store');
          res.setHeader('connection', 'keep-alive');
          res.setHeader('x-accel-buffering', 'no');
          if (typeof res.flushHeaders === 'function') res.flushHeaders();

          sseClients.add(res);
          const cleanup = () => { sseClients.delete(res); };
          req.on('close', cleanup);
          res.on('close', cleanup);
          res.on('error', cleanup);

          try {
            res.write(`event: state\ndata: ${JSON.stringify(snapshot())}\n\n`);
          } catch {
            cleanup();
          }
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/state`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'GET') {
            sendMethodNotAllowed(res, 'GET');
            return;
          }
          if (ensureStorage) await ensureStorage().catch(() => {});
          sendJson(res, 200, snapshot());
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/folders`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          try {
            if (ensureStorage) await ensureStorage().catch(() => {});
            const body = await readJsonBody(req);
            const folder = await createFolder(body);
            sendJson(res, 200, { ok: true, folder, state: snapshot() });
          } catch (err) {
            sendJson(res, 400, { code: 'invalid-request', message: err instanceof Error ? err.message : String(err) });
          }
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/folders/update`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          try {
            if (ensureStorage) await ensureStorage().catch(() => {});
            const body = await readJsonBody(req);
            const folder = await updateFolder(body);
            sendJson(res, 200, { ok: true, folder, state: snapshot() });
          } catch (err) {
            sendJson(res, 400, { code: 'invalid-request', message: err instanceof Error ? err.message : String(err) });
          }
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/folders/delete`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          try {
            if (ensureStorage) await ensureStorage().catch(() => {});
            const body = await readJsonBody(req);
            const result = await deleteFolder(body);
            sendJson(res, 200, { ok: true, ...result, state: snapshot() });
          } catch (err) {
            sendJson(res, 400, { code: 'invalid-request', message: err instanceof Error ? err.message : String(err) });
          }
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/assign`,
        handler: async (req, res, peer) => {
          if (!guardOwner(peer, res)) return;
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          try {
            if (ensureStorage) await ensureStorage().catch(() => {});
            const body = await readJsonBody(req);
            const result = await assignSessions(body);
            sendJson(res, 200, { ok: true, ...result, state: snapshot() });
          } catch (err) {
            sendJson(res, 400, { code: 'invalid-request', message: err instanceof Error ? err.message : String(err) });
          }
        },
      }),
    );
  });

  // ---- Agent tool so users can organize workspace folders via natural language ----
  ctx.inject(['tools'], (tctx) => {
    const folderSchema = {
      type: 'object',
      properties: {
        id: { type: 'string' },
        workspaceId: { type: 'string' },
        name: { type: 'string' },
        color: { type: 'string' },
        collapsed: { type: 'boolean' },
        order: { type: 'number' },
        createdAt: { type: 'number' },
        updatedAt: { type: 'number' },
      },
      required: ['id', 'workspaceId', 'name', 'color', 'collapsed', 'order'],
      additionalProperties: true,
    };

    tctx.effect(() =>
      tctx.tools.register({
        name: 'session_folders',
        description:
          'Manage secondary session folders inside DeepSeek Harness workspaces: list folders and assignments, create/rename/recolor/delete folders, or assign/unassign session IDs to a folder.',
        parameters: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: ['list', 'create_folder', 'update_folder', 'delete_folder', 'assign', 'unassign'],
              description: 'Operation to perform on workspace session folders.',
            },
            workspace_id: {
              type: 'string',
              description: 'Workspace ID (required for create_folder; optional filter for list).',
            },
            folder_id: {
              type: 'string',
              description: 'Folder ID (required for update_folder, delete_folder, assign).',
            },
            name: {
              type: 'string',
              description: 'Folder display name (required for create_folder; optional for update_folder).',
            },
            color: {
              type: 'string',
              enum: ['blue', 'emerald', 'amber', 'rose', 'violet', 'slate'],
              description: 'Optional folder accent color.',
            },
            session_ids: {
              type: 'array',
              items: { type: 'string' },
              description: 'Session IDs to assign or unassign (also optional during create_folder).',
            },
          },
          required: ['action'],
        },
        output: {
          schema: {
            type: 'object',
            properties: {
              ok: { type: 'boolean' },
              folders: { type: 'array', items: folderSchema },
              folder: folderSchema,
              assignments: { type: 'object', additionalProperties: true },
              deletedId: { type: 'string' },
              changed: { type: 'number' },
              folderId: { oneOf: [{ type: 'string' }, { type: 'null' }] },
              error: { type: 'string' },
            },
            required: ['ok'],
            additionalProperties: false,
          },
          render: (_args, value) => [
            { type: 'text', text: JSON.stringify(value, null, 2) },
          ],
        },
        async execute(args) {
          if (ensureStorage) await ensureStorage().catch(() => {});
          const input = args && typeof args === 'object' ? args : {};
          try {
            switch (input.action) {
              case 'list': {
                const snap = snapshot();
                const wsFilter = sanitizeId(input.workspace_id);
                const folders = wsFilter
                  ? snap.folders.filter((f) => f.workspaceId === wsFilter)
                  : snap.folders;
                const folderSet = new Set(folders.map((f) => f.id));
                const assignments = wsFilter
                  ? Object.fromEntries(Object.entries(snap.assignments).filter(([, fid]) => folderSet.has(fid)))
                  : snap.assignments;
                return { ok: true, folders, assignments };
              }
              case 'create_folder': {
                const folder = await createFolder({
                  workspaceId: input.workspace_id,
                  name: input.name,
                  color: input.color,
                  sessionIds: input.session_ids,
                });
                return { ok: true, folder };
              }
              case 'update_folder': {
                const folder = await updateFolder({
                  id: input.folder_id,
                  name: input.name,
                  color: input.color,
                });
                return { ok: true, folder };
              }
              case 'delete_folder': {
                const res = await deleteFolder({ id: input.folder_id });
                return { ok: true, deletedId: res.deletedId };
              }
              case 'assign': {
                const res = await assignSessions({
                  sessionIds: input.session_ids,
                  folderId: input.folder_id,
                });
                return { ok: true, changed: res.changed, folderId: res.folderId };
              }
              case 'unassign': {
                const res = await assignSessions({
                  sessionIds: input.session_ids,
                  folderId: null,
                });
                return { ok: true, changed: res.changed, folderId: null };
              }
              default:
                return { ok: false, error: `Unknown action: ${String(input.action)}` };
            }
          } catch (err) {
            return { ok: false, error: err instanceof Error ? err.message : String(err) };
          }
        },
      }),
    );
  });

  ctx.effect(() => () => {
    disposed = true;
  });
}
