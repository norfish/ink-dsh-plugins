/**
 * Host half of @inkai/dsh-next-prompt:
 * Watches completed session turns, generates a concise predicted next user
 * prompt using a lightweight auxiliary LLM call at minimal reasoning effort,
 * and serves live per-session predictions to the Web UI via SSE/HTTP, slash
 * command (/predict), and the shared next_prompt_predict agent tool.
 */

export const name = 'next-prompt';
export const inject = ['llm', 'sessions'];

const BASE_PATH = '/api/local-next-prompt';
const MAX_BODY_BYTES = 32 * 1024;
const TURN_END_DEBOUNCE_MS = 180;
const SSE_PING_INTERVAL_MS = 25_000;
const MAX_PREDICTION_CHARS = 160;
const MAX_RETAINED_SESSIONS = 100;
const STORAGE_UNIT_NAME = 'local_next_prompt';

function resolveConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const enabled = typeof src.enabled === 'boolean' ? src.enabled : true;
  const maxOutputTokens =
    Number.isInteger(src.maxOutputTokens) && src.maxOutputTokens >= 64 && src.maxOutputTokens <= 8192
      ? src.maxOutputTokens
      : 4096;
  const timeoutMs =
    Number.isInteger(src.timeoutMs) && src.timeoutMs >= 2000 && src.timeoutMs <= 120_000
      ? src.timeoutMs
      : 45_000;
  const maxInputChars =
    Number.isInteger(src.maxInputChars) && src.maxInputChars >= 1000 && src.maxInputChars <= 32_000
      ? src.maxInputChars
      : 8000;
  const provider =
    typeof src.provider === 'string' && src.provider.trim() !== '' ? src.provider.trim() : undefined;
  const model =
    typeof src.model === 'string' && src.model.trim() !== '' ? src.model.trim() : undefined;
  return {
    enabled,
    maxOutputTokens,
    timeoutMs,
    maxInputChars,
    provider: provider && model ? provider : undefined,
    model: provider && model ? model : undefined,
  };
}

function stripInjectedTags(text) {
  return String(text || '')
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/gi, '')
    .replace(/<openviking-context[^>]*>[\s\S]*?<\/openviking-context>/gi, '')
    .replace(/<skill_content[^>]*>[\s\S]*?<\/skill_content>/gi, '')
    .trim();
}

function truncateMiddle(text, maxLen) {
  if (text.length <= maxLen) return text;
  const head = Math.floor(maxLen * 0.3);
  const tail = maxLen - head - 5;
  return `${text.slice(0, head)}\n...\n${text.slice(text.length - tail)}`;
}

function truncateTail(text, maxLen) {
  if (text.length <= maxLen) return text;
  return `...\n${text.slice(text.length - (maxLen - 4))}`;
}

function extractMessageText(message, isUser) {
  if (!message || !Array.isArray(message.content)) return '';
  const parts = [];
  for (const block of message.content) {
    if (block && block.type === 'text' && typeof block.text === 'string') {
      parts.push(block.text);
    }
  }
  const joined = parts.join('\n').trim();
  return isUser ? stripInjectedTags(joined) : joined;
}

function extractToolNames(message) {
  if (!message || !Array.isArray(message.content)) return [];
  const names = [];
  const seen = new Set();
  for (const block of message.content) {
    if (block && block.type === 'tool-call' && typeof block.name === 'string' && !seen.has(block.name)) {
      seen.add(block.name);
      names.push(block.name);
    }
  }
  return names;
}

function buildDigestFromMessages(messages, maxInputChars) {
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const entries = [];
  let pendingTools = [];

  for (const msg of messages) {
    if (!msg) continue;
    if (msg.role === 'user') {
      if (msg.source && msg.source.kind !== 'user') continue;
      const text = extractMessageText(msg, true);
      if (!text) continue;
      pendingTools = [];
      entries.push({ role: 'user', text });
    } else if (msg.role === 'assistant') {
      const tools = extractToolNames(msg);
      for (const toolName of tools) {
        if (!pendingTools.includes(toolName)) pendingTools.push(toolName);
      }
      const text = extractMessageText(msg, false);
      if (!text) continue;
      entries.push({
        role: 'assistant',
        text,
        tools: pendingTools.length > 0 ? [...pendingTools] : [],
      });
      pendingTools = [];
    }
  }

  const hasUser = entries.some((item) => item.role === 'user');
  const hasAssistant = entries.some((item) => item.role === 'assistant');
  if (!hasUser || !hasAssistant) return null;

  // Keep up to the last 8 user/assistant messages.
  const recent = entries.slice(-8);
  const lastIndex = recent.length - 1;
  const formatted = [];

  for (let i = 0; i < recent.length; i += 1) {
    const item = recent[i];
    const isLast = i === lastIndex;
    const isSecondLast = i === lastIndex - 1;
    let body;
    if (isLast && item.role === 'assistant') {
      body = truncateTail(item.text, 3200);
    } else if (isSecondLast && item.role === 'user') {
      body = truncateMiddle(item.text, 1000);
    } else if (item.role === 'user') {
      body = truncateMiddle(item.text, 500);
    } else {
      body = truncateTail(item.text, 600);
    }
    const toolNote =
      item.role === 'assistant' && Array.isArray(item.tools) && item.tools.length > 0
        ? ` [tools: ${item.tools.slice(0, 8).join(', ')}]`
        : '';
    formatted.push(`${item.role === 'user' ? 'User' : 'Assistant'}${toolNote}:\n${body}`);
  }

  let digest = formatted.join('\n\n');
  if (digest.length > maxInputChars) {
    digest = truncateTail(digest, maxInputChars);
  }
  return digest;
}

/**
 * Build a compact, high-signal digest of recent turns for next-prompt prediction.
 * Preserves the tail of the latest assistant message (where conclusions, options,
 * and questions appear) and summarizes tools used in the last assistant turn.
 */
function buildConversationDigest(session, maxInputChars) {
  let messages;
  try {
    messages = session.deriveMessages();
  } catch {
    return null;
  }
  return buildDigestFromMessages(messages, maxInputChars);
}

/** Extract messages and latest model route from a cold ReadonlySessionData log. */
function extractFromReadonlyData(readonlyData) {
  const events = readonlyData.snapshotEvents();
  const messages = [];
  let route = null;
  for (const ev of events) {
    if (!ev || !ev.data) continue;
    if (ev.type === 'user/message') {
      messages.push(ev.data);
    } else if (ev.type === 'assistant/message' && ev.data.message) {
      messages.push(ev.data.message);
    } else if (
      ev.type === 'request/header' &&
      ev.data.header &&
      ev.data.header.config &&
      ev.data.header.config.provider &&
      ev.data.header.config.model
    ) {
      route = {
        provider: ev.data.header.config.provider,
        model: ev.data.header.config.model,
      };
    }
  }
  return { messages, route };
}

function buildSystemPrompt(avoidText, force, modelId) {
  const lines = [
    'You predict the single most likely next message the human user will type in an AI coding-assistant conversation.',
    'Rules:',
    '- Output ONLY the predicted user message on ONE single line of plain text.',
    '- Write in the user\'s voice (an imperative request, decision, or concise follow-up question ready to send as-is).',
    '- Match the exact language the user uses (e.g., Simplified Chinese if the user writes Chinese, English if English). Keep technical identifiers intact.',
    '- Keep it crisp and scannable: ideally 6-28 Chinese characters or 4-14 English words.',
    '- Ground it strictly in the latest assistant reply and actions:',
    '  * If the assistant asked a question or proposed concrete options/next steps, predict the most natural affirmative follow-up.',
    '  * If code or config was just modified, predict verification, testing, review, or the logical next step.',
    '  * If an analysis or plan was just delivered, predict starting implementation or drilling into the main action.',
    '- NO quotes, NO Markdown, NO code fences, NO bullet points, NO numbering, NO labels like "Next:" or "User:", and NO explanation.',
    force
      ? '- The user explicitly requested a suggestion: always return one helpful, concrete follow-up prompt (never return NONE).'
      : '- If the task is completely wrapped up and there is no natural follow-up, output exactly: NONE',
  ];
  if (typeof modelId === 'string' && /deepseek-v4\.1-flash/i.test(modelId)) {
    lines.push(
      '- 思考约束（仅限本任务）：仅思考 1 句（<=20 tokens）即刻输出；一旦首个贴合上下文的自然追问成型立刻停思，严禁比较备选或复查（一旦冒出 Alternatively / Maybe / Could / Let\'s verify 念头当场停思直接输出）；无工具环境严禁输出任何工具调用或 DSML 标记。',
    );
  }
  if (avoidText) {
    lines.push(
      `- Provide a meaningfully different follow-up angle from this previous suggestion (do not repeat or merely rephrase it): ${JSON.stringify(avoidText)}`,
    );
  }
  return lines.join('\n');
}

function cleanPrediction(rawText) {
  if (typeof rawText !== 'string') return '';
  let text = rawText.trim();
  if (!text) return '';

  // Strip wrapping fenced code block if a model ignored plain-text rule.
  if (text.startsWith('```')) {
    text = text.replace(/^```[a-zA-Z0-9_-]*\s*/u, '').replace(/\s*```$/u, '').trim();
  }

  // Pick the first meaningful non-empty line.
  const line =
    text
      .split(/\r?\n/u)
      .map((l) => l.trim())
      .find((l) => l.length > 0) || '';
  if (!line) return '';

  let cleaned = line
    // Strip common leading prefixes or list markers.
    .replace(
      /^(?:next(?:\s+prompt)?|suggested(?:\s+prompt)?|suggestion|user|follow[- ]?up|下一步(?:建议|输入)?|建议输入|预测(?:输入)?)\s*[:：]\s*/iu,
      '',
    )
    .replace(/^(?:[-*•]+|\d+[.)、])\s+/u, '')
    .trim();

  // Strip balanced wrapping quotes / backticks / emphasis.
  const pairs = [
    ['"', '"'],
    ["'", "'"],
    ['`', '`'],
    ['“', '”'],
    ['「', '」'],
    ['『', '』'],
    ['**', '**'],
  ];
  let unwrapped = true;
  while (unwrapped && cleaned.length >= 2) {
    unwrapped = false;
    for (const [open, close] of pairs) {
      if (cleaned.startsWith(open) && cleaned.endsWith(close) && cleaned.length > open.length + close.length) {
        cleaned = cleaned.slice(open.length, cleaned.length - close.length).trim();
        unwrapped = true;
      }
    }
  }

  cleaned = cleaned.replace(/\s+/gu, ' ').trim();
  if (!cleaned) return '';
  if (/^(?:none|n\/a|null|无|无需|没有)$/iu.test(cleaned)) return '';
  if (cleaned.length > MAX_PREDICTION_CHARS) {
    cleaned = cleaned.slice(0, MAX_PREDICTION_CHARS).trim();
  }
  return cleaned;
}

function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return;
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

function sendMethodNotAllowed(res, allow) {
  if (res.writableEnded || res.destroyed) return;
  res.statusCode = 405;
  res.setHeader('allow', allow);
  res.end();
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > MAX_BODY_BYTES) {
      req.resume();
      return { ok: false, status: 413, message: 'request body too large' };
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks, total).toString('utf8').trim();
  if (!raw) return { ok: true, value: {} };
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, message: 'JSON object expected' };
    }
    return { ok: true, value: parsed };
  } catch {
    return { ok: false, status: 400, message: 'invalid JSON body' };
  }
}

export function apply(ctx, rawConfig) {
  const cfg = resolveConfig(rawConfig);
  let enabled = cfg.enabled;
  /** @type {{ provider: string, model: string } | null} null = use config default or session model; 'auto' = explicitly follow session model */
  let modelOverride = null;
  let disposed = false;
  let kvUnit = null;

  /** @type {Map<string, { sessionId: string, status: string, text: string, updatedAt: number, turn: number, model?: string, error?: string }>} */
  const predictions = new Map();
  /** @type {Map<string, { seq: number, abort: AbortController }>} */
  const inFlight = new Map();
  /** @type {Map<string, number>} */
  const runSeqBySession = new Map();
  /** @type {Map<string, ReturnType<typeof setTimeout>>} */
  const debounceTimers = new Map();
  /** @type {Set<import('node:http').ServerResponse>} */
  const sseClients = new Set();

  function nextRunSeq(sessionId) {
    const next = (runSeqBySession.get(sessionId) || 0) + 1;
    runSeqBySession.set(sessionId, next);
    return next;
  }

  function trimPredictionCache() {
    if (predictions.size <= MAX_RETAINED_SESSIONS) return;
    const keys = [...predictions.keys()];
    const excess = predictions.size - MAX_RETAINED_SESSIONS;
    for (let i = 0; i < excess; i += 1) {
      predictions.delete(keys[i]);
    }
  }

  function broadcastSse(eventName, payload) {
    if (sseClients.size === 0) return;
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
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

  function effectiveOverrideRoute() {
    if (modelOverride === 'auto') return null;
    if (modelOverride && modelOverride.provider && modelOverride.model) {
      return modelOverride;
    }
    if (cfg.provider && cfg.model) {
      return { provider: cfg.provider, model: cfg.model };
    }
    return null;
  }

  function snapshotObject() {
    const map = {};
    for (const [sid, entry] of predictions.entries()) {
      if (entry && entry.status !== 'idle') {
        map[sid] = entry;
      }
    }
    const route = effectiveOverrideRoute();
    return {
      enabled,
      configuredModel: route ? `${route.provider}/${route.model}` : 'auto',
      predictions: map,
    };
  }

  function setEntry(sessionId, entry) {
    if (!entry || entry.status === 'idle') {
      predictions.delete(sessionId);
      broadcastSse('update', {
        sessionId,
        entry: { sessionId, status: 'idle', text: '', updatedAt: Date.now(), turn: 0 },
      });
      return;
    }
    predictions.set(sessionId, entry);
    trimPredictionCache();
    broadcastSse('update', { sessionId, entry });
  }

  function clearPendingTimer(sessionId) {
    const timer = debounceTimers.get(sessionId);
    if (timer !== undefined) {
      clearTimeout(timer);
      debounceTimers.delete(sessionId);
    }
  }

  function abortInFlight(sessionId) {
    clearPendingTimer(sessionId);
    nextRunSeq(sessionId);
    const active = inFlight.get(sessionId);
    if (active) {
      inFlight.delete(sessionId);
      try {
        active.abort.abort(new Error('superseded'));
      } catch {
        // ignore
      }
    }
  }

  function dismissSession(sessionId) {
    if (!sessionId) return { ok: false, error: 'sessionId is required' };
    abortInFlight(sessionId);
    setEntry(sessionId, null);
    return { ok: true, sessionId, status: 'idle' };
  }

  function resolveDefaultRoute() {
    const defaultModel = ctx.get('agentDefaultModel');
    if (defaultModel && typeof defaultModel.currentSelection === 'function') {
      try {
        const sel = defaultModel.currentSelection();
        if (sel && sel.provider && sel.model) {
          return { provider: sel.provider, model: sel.model };
        }
      } catch {
        // fall through
      }
    }
    return null;
  }

  function resolveSessionFallbackRoute(session) {
    if (session) {
      try {
        const header = session.requestHeader();
        if (header && header.config && header.config.provider && header.config.model) {
          return { provider: header.config.provider, model: header.config.model };
        }
      } catch {
        // fall through
      }
    }
    return resolveDefaultRoute();
  }

  function resolveRoutesForSession(session) {
    const override = effectiveOverrideRoute();
    const fallback = resolveSessionFallbackRoute(session);
    if (override) {
      const same = fallback && fallback.provider === override.provider && fallback.model === override.model;
      return { primary: override, fallback: same ? null : fallback };
    }
    return { primary: fallback, fallback: null };
  }

  async function runSingleLlmCall(route, { sessionId, digest, previousText, force, signal }) {
    const prepared = await ctx.llm.prepareCall(
      {
        provider: route.provider,
        model: route.model,
        maxTokens: cfg.maxOutputTokens,
      },
      signal,
      (controls, modelInfo) => {
        const lowestEffort = modelInfo?.reasoning?.efforts?.[0]?.id;
        const nextControls =
          lowestEffort === undefined ? { ...controls } : { ...controls, reasoningEffort: lowestEffort };
        // Reasoning-enabled models may spend tokens before emitting visible text;
        // ensure enough headroom so a 1-line prediction is never starved.
        if (lowestEffort !== undefined && String(lowestEffort).toLowerCase() !== 'none') {
          nextControls.maxTokens = Math.max(nextControls.maxTokens || 0, 1024);
        }
        return nextControls;
      },
    );

    const system = buildSystemPrompt(previousText, force, route.model);
    const userPrompt = `Conversation transcript (most recent last):\n\n${digest}\n\nPredict the single most likely next message from the User:`;

    const options = {
      ...prepared.config,
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: userPrompt }],
        },
      ],
      system,
      sessionId,
      signal,
    };

    let raw = '';
    let reasoningChars = 0;
    let usage = null;
    let finishReason = null;
    for await (const chunk of prepared.stream(options)) {
      if (signal.aborted) {
        return { aborted: true, raw, reasoningChars, usage, finishReason };
      }
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') {
        raw += chunk.text;
      } else if (chunk.type === 'reasoning-delta' && typeof chunk.text === 'string') {
        reasoningChars += chunk.text.length;
      } else if (chunk.type === 'usage' && chunk.usage) {
        usage = chunk.usage;
      } else if (chunk.type === 'finish') {
        finishReason = chunk.reason;
      }
    }
    return { aborted: false, raw, reasoningChars, usage, finishReason };
  }

  async function predictFromSource({ sessionId, digest, route, fallbackRoute, force, turn, signal }) {
    if (disposed || !sessionId) {
      return { ok: false, error: 'session unavailable' };
    }
    if (!digest) {
      return { ok: false, error: 'conversation has no completed user/assistant exchange yet' };
    }
    if (!route) {
      return { ok: false, error: 'no model route available for prediction' };
    }

    const previousText = force ? predictions.get(sessionId)?.text || '' : '';
    abortInFlight(sessionId);
    const runSeq = nextRunSeq(sessionId);
    const controller = new AbortController();
    inFlight.set(sessionId, { seq: runSeq, abort: controller });

    let timedOut = false;
    let callerAborted = false;

    const onCallerAbort = () => {
      callerAborted = true;
      try {
        controller.abort(new Error('caller aborted'));
      } catch {
        // ignore
      }
    };
    if (signal) {
      if (signal.aborted) {
        onCallerAbort();
      } else {
        signal.addEventListener('abort', onCallerAbort, { once: true });
      }
    }

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      try {
        controller.abort(new Error('prediction timed out'));
      } catch {
        // ignore
      }
    }, cfg.timeoutMs);

    const isSuperseded = () => disposed || runSeqBySession.get(sessionId) !== runSeq;
    const startedAt = Date.now();

    setEntry(sessionId, {
      sessionId,
      status: 'loading',
      text: '',
      updatedAt: startedAt,
      turn,
      model: `${route.provider}/${route.model}`,
    });

    try {
      if (callerAborted) {
        setEntry(sessionId, null);
        return { ok: false, error: 'cancelled' };
      }

      let usedRoute = route;
      let result;
      try {
        result = await runSingleLlmCall(route, {
          sessionId,
          digest,
          previousText,
          force,
          signal: controller.signal,
        });
      } catch (primaryErr) {
        // If a configured override route fails (e.g. removed from gateway) and we still
        // have time + a session fallback route, seamlessly fall back once.
        if (fallbackRoute && !isSuperseded() && !timedOut && !callerAborted) {
          usedRoute = fallbackRoute;
          result = await runSingleLlmCall(fallbackRoute, {
            sessionId,
            digest,
            previousText,
            force,
            signal: controller.signal,
          });
        } else {
          throw primaryErr;
        }
      }

      if (isSuperseded()) {
        return { ok: false, error: 'cancelled' };
      }
      if (timedOut) {
        throw new Error('prediction timed out');
      }
      if (callerAborted || result.aborted) {
        setEntry(sessionId, null);
        return { ok: false, error: 'cancelled' };
      }

      const { raw, reasoningChars, usage, finishReason } = result;

      if (finishReason && (finishReason.kind === 'error' || finishReason.kind === 'aborted')) {
        const msg = finishReason.failure?.message || `prediction ${finishReason.kind}`;
        throw new Error(msg);
      }

      if (finishReason && finishReason.kind === 'max-tokens' && !raw.trim()) {
        throw new Error('model exhausted output tokens before producing a suggestion');
      }

      const latencyMs = Date.now() - startedAt;
      const text = cleanPrediction(raw);
      if (!text) {
        setEntry(sessionId, null);
        return {
          ok: true,
          sessionId,
          status: 'idle',
          text: '',
          model: `${usedRoute.provider}/${usedRoute.model}`,
          latencyMs,
        };
      }

      const entry = {
        sessionId,
        status: 'ready',
        text,
        updatedAt: Date.now(),
        turn,
        model: `${usedRoute.provider}/${usedRoute.model}`,
        latencyMs,
        reasoningChars,
        ...(usage ? { usage } : {}),
      };
      setEntry(sessionId, entry);
      return { ok: true, entry };
    } catch (err) {
      if (isSuperseded()) {
        return { ok: false, error: 'cancelled' };
      }
      if (callerAborted && !timedOut) {
        setEntry(sessionId, null);
        return { ok: false, error: 'cancelled' };
      }
      const message = timedOut
        ? 'prediction timed out'
        : err instanceof Error
          ? err.message
          : String(err);
      if (force) {
        setEntry(sessionId, {
          sessionId,
          status: 'error',
          text: '',
          updatedAt: Date.now(),
          turn,
          error: message,
        });
      } else {
        // Silent fallback on automatic background predictions so we never nag the user.
        setEntry(sessionId, null);
      }
      return { ok: false, error: message };
    } finally {
      clearTimeout(timeoutTimer);
      if (signal) {
        signal.removeEventListener('abort', onCallerAbort);
      }
      const current = inFlight.get(sessionId);
      if (current && current.seq === runSeq) {
        inFlight.delete(sessionId);
      }
    }
  }

  async function predictForSession(session, opts = {}) {
    if (disposed || !session) {
      return { ok: false, error: 'session unavailable' };
    }
    const force = opts.force === true;
    const turn = typeof opts.turn === 'number' ? opts.turn : 0;
    if (!force && session.header && session.header.origin === 'subagent') {
      return { ok: false, error: 'subagent session skipped' };
    }
    const digest = buildConversationDigest(session, cfg.maxInputChars);
    const { primary, fallback } = resolveRoutesForSession(session);
    return predictFromSource({
      sessionId: session.id,
      digest,
      route: primary,
      fallbackRoute: fallback,
      force,
      turn,
      signal: opts.signal,
    });
  }

  async function predictBySessionId(sessionId, force, signal) {
    if (!sessionId) return { ok: false, error: 'sessionId is required' };
    const live = ctx.sessions.get(sessionId);
    if (live) {
      return predictForSession(live, { force: Boolean(force), signal });
    }
    // Cold/persisted session fallback so "Predict next" works on any opened historical session.
    const sessionData = ctx.get('sessionData');
    if (sessionData && typeof sessionData.open === 'function') {
      try {
        const readonlyData = await sessionData.open(sessionId, { mode: 'read', signal });
        const { messages, route: loggedRoute } = extractFromReadonlyData(readonlyData);
        const digest = buildDigestFromMessages(messages, cfg.maxInputChars);
        const override = effectiveOverrideRoute();
        const fallback = loggedRoute || resolveDefaultRoute();
        const route = override || fallback;
        const fallbackRoute =
          override && fallback && (fallback.provider !== override.provider || fallback.model !== override.model)
            ? fallback
            : null;
        return predictFromSource({
          sessionId,
          digest,
          route,
          fallbackRoute,
          force: Boolean(force),
          turn: 0,
          signal,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { ok: false, error: `unable to read session "${sessionId}": ${msg}` };
      }
    }
    return { ok: false, error: `session "${sessionId}" is not currently loaded` };
  }

  async function persistPreferences() {
    const unit = kvUnit || (typeof ensureStorage === 'function' ? await ensureStorage() : null);
    if (!unit) return { persisted: false };
    try {
      await unit.setGlobal({ enabled, modelOverride });
      return { persisted: true };
    } catch (err) {
      return { persisted: false, persistError: err instanceof Error ? err.message : String(err) };
    }
  }

  function broadcastConfig() {
    const route = effectiveOverrideRoute();
    broadcastSse('config', {
      enabled,
      configuredModel: route ? `${route.provider}/${route.model}` : 'auto',
    });
  }

  async function setAutoEnabled(nextEnabled, persist = true) {
    const value = Boolean(nextEnabled);
    enabled = value;
    if (!enabled) {
      for (const sid of [...debounceTimers.keys()]) clearPendingTimer(sid);
      for (const sid of [...inFlight.keys()]) abortInFlight(sid);
      for (const [sid, entry] of [...predictions.entries()]) {
        if (entry && entry.status === 'loading') {
          setEntry(sid, null);
        }
      }
    }
    broadcastConfig();

    const save = persist ? await persistPreferences() : { persisted: false };
    return {
      ok: true,
      enabled,
      ...save,
    };
  }

  async function listAvailableModels() {
    const providers = ctx.llm.listProviders();
    const groups = [];
    for (const p of providers) {
      try {
        const models = await ctx.llm.listModels(p.id);
        groups.push({
          provider: p.id,
          name: p.name,
          models: models.map((m) => ({ id: m.id, name: m.name })),
        });
      } catch (err) {
        groups.push({
          provider: p.id,
          name: p.name,
          models: [],
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    const route = effectiveOverrideRoute();
    return {
      configuredModel: route ? `${route.provider}/${route.model}` : 'auto',
      groups,
    };
  }

  async function setModelOverride(input, persist = true) {
    if (input === 'auto' || (input && typeof input === 'object' && input.auto === true)) {
      modelOverride = 'auto';
      broadcastConfig();
      const save = persist ? await persistPreferences() : { persisted: false };
      return { ok: true, configuredModel: 'auto', ...save };
    }

    let provider = '';
    let model = '';
    if (typeof input === 'string') {
      const trimmed = input.trim();
      const slash = trimmed.indexOf('/');
      if (slash > 0) {
        provider = trimmed.slice(0, slash).trim();
        model = trimmed.slice(slash + 1).trim();
      } else {
        model = trimmed;
      }
    } else if (input && typeof input === 'object') {
      provider = typeof input.provider === 'string' ? input.provider.trim() : '';
      model = typeof input.model === 'string' ? input.model.trim() : '';
    }

    if (!model) {
      return { ok: false, error: 'model id is required (or pass "auto")' };
    }

    const catalog = await listAvailableModels();
    if (!provider) {
      const matches = [];
      for (const group of catalog.groups) {
        if (group.models.some((m) => m.id === model)) {
          matches.push(group.provider);
        }
      }
      if (matches.length === 1) {
        provider = matches[0];
      } else if (matches.length > 1) {
        return {
          ok: false,
          error: `model "${model}" exists in multiple providers (${matches.join(', ')}); specify "<provider>/${model}"`,
        };
      } else {
        return { ok: false, error: `model "${model}" not found in any registered provider` };
      }
    } else {
      const group = catalog.groups.find((g) => g.provider === provider);
      if (!group) {
        return { ok: false, error: `provider "${provider}" is not registered` };
      }
      if (group.models.length > 0 && !group.models.some((m) => m.id === model)) {
        return { ok: false, error: `model "${model}" is not listed under provider "${provider}"` };
      }
    }

    modelOverride = { provider, model };
    broadcastConfig();
    const save = persist ? await persistPreferences() : { persisted: false };
    return {
      ok: true,
      configuredModel: `${provider}/${model}`,
      provider,
      model,
      ...save,
    };
  }

  function getStatus(sessionId) {
    const route = effectiveOverrideRoute();
    const configuredModel = route ? `${route.provider}/${route.model}` : 'auto';
    if (sessionId) {
      return {
        enabled,
        configuredModel,
        prediction: predictions.get(sessionId) || {
          sessionId,
          status: 'idle',
          text: '',
          updatedAt: 0,
          turn: 0,
        },
      };
    }
    return snapshotObject();
  }

  // ---- Optional non-restarting persistence via ctx.storage KV facet ----

  let ensureStorage = null;

  ctx.inject(['storage'], (sctx) => {
    let closed = false;
    let openedUnit = null;
    let openingPromise = null;

    const openStorage = async () => {
      if (closed || disposed) return null;
      if (openedUnit) return openedUnit;
      if (openingPromise) return openingPromise;
      openingPromise = (async () => {
        try {
          const names = sctx.storage.backend.names();
          for (const backendName of names) {
            const backend = sctx.storage.backend.get(backendName);
            if (!backend || !backend.kv) continue;
            const unit = await backend.kv.open({
              name: STORAGE_UNIT_NAME,
              version: 1,
              tables: [],
              hasGlobal: true,
            });
            if (closed || disposed) {
              await unit.close().catch(() => {});
              return null;
            }
            openedUnit = unit;
            kvUnit = unit;
            const loaded = await unit.loadAll();
            if (!closed && !disposed && loaded && loaded.global && typeof loaded.global === 'object') {
              let changed = false;
              if (typeof loaded.global.enabled === 'boolean') {
                enabled = loaded.global.enabled;
                changed = true;
              }
              const savedModel = loaded.global.modelOverride;
              if (savedModel === 'auto') {
                modelOverride = 'auto';
                changed = true;
              } else if (
                savedModel &&
                typeof savedModel === 'object' &&
                typeof savedModel.provider === 'string' &&
                savedModel.provider.trim() !== '' &&
                typeof savedModel.model === 'string' &&
                savedModel.model.trim() !== ''
              ) {
                modelOverride = {
                  provider: savedModel.provider.trim(),
                  model: savedModel.model.trim(),
                };
                changed = true;
              }
              if (changed) broadcastConfig();
            }
            return unit;
          }
        } catch {
          // Fall back gracefully to config default + in-memory state if storage is unavailable.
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
          if (resolved && resolved !== u) {
            await resolved.close().catch(() => {});
          }
        }
        if (u) {
          await u.close().catch(() => {});
        }
      })();
    });
  });

  // ---- Observe session lifecycle events ----

  ctx.on('session/event', (session, event) => {
    if (disposed || !session || !event) return;
    const sessionId = session.id;

    if (event.type === 'turn/start') {
      abortInFlight(sessionId);
      if (predictions.has(sessionId)) {
        setEntry(sessionId, null);
      }
      return;
    }

    if (event.type === 'user/message') {
      if (event.data && event.data.source && event.data.source.kind === 'user') {
        abortInFlight(sessionId);
        if (predictions.has(sessionId)) {
          setEntry(sessionId, null);
        }
      }
      return;
    }

    if (event.type === 'turn/end') {
      if (!enabled) return;
      if (session.header && session.header.origin === 'subagent') return;
      const reasonKind = event.data && event.data.reason ? event.data.reason.kind : '';
      if (reasonKind !== 'completed') return;

      const turn = typeof event.data.turn === 'number' ? event.data.turn : 0;
      clearPendingTimer(sessionId);
      const timer = setTimeout(() => {
        debounceTimers.delete(sessionId);
        if (disposed || !enabled) return;
        const liveSession = ctx.sessions.get(sessionId);
        if (!liveSession) return;
        const agents = ctx.get('agents');
        if (agents && typeof agents.turnBoundaryOf === 'function') {
          try {
            const boundary = agents.turnBoundaryOf(liveSession);
            if (boundary && boundary.openTurnStartSeq !== null) return;
          } catch {
            // ignore
          }
        }
        void predictForSession(liveSession, { turn, force: false });
      }, TURN_END_DEBOUNCE_MS);
      debounceTimers.set(sessionId, timer);
    }
  });

  ctx.on('session/disposed', (session) => {
    if (!session) return;
    abortInFlight(session.id);
    predictions.delete(session.id);
    runSeqBySession.delete(session.id);
  });

  // ---- HTTP + SSE endpoints for the Web UI ----

  ctx.inject(['webServer'], (wctx) => {
    const pingInterval = setInterval(() => {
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
      clearInterval(pingInterval);
      for (const res of [...sseClients]) {
        try {
          res.end();
        } catch {
          // ignore
        }
      }
      sseClients.clear();
    });

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/events`,
        handler: (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
            return;
          }
          if (req.method !== 'GET') {
            sendMethodNotAllowed(res, 'GET');
            return;
          }
          res.statusCode = 200;
          res.setHeader('content-type', 'text/event-stream; charset=utf-8');
          res.setHeader('cache-control', 'no-store');
          res.setHeader('connection', 'keep-alive');
          res.setHeader('x-accel-buffering', 'no');
          if (typeof res.flushHeaders === 'function') res.flushHeaders();

          sseClients.add(res);
          const cleanup = () => {
            sseClients.delete(res);
          };
          req.on('close', cleanup);
          res.on('close', cleanup);
          res.on('error', cleanup);

          try {
            res.write(`event: snapshot\ndata: ${JSON.stringify(snapshotObject())}\n\n`);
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
        handler: (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
            return;
          }
          if (req.method !== 'GET') {
            sendMethodNotAllowed(res, 'GET');
            return;
          }
          sendJson(res, 200, snapshotObject());
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/predict`,
        handler: async (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
            return;
          }
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          const body = await readJsonBody(req);
          if (!body.ok) {
            sendJson(res, body.status, { ok: false, error: body.message });
            return;
          }
          const sessionId = typeof body.value.sessionId === 'string' ? body.value.sessionId : '';
          const force = body.value.force !== false;
          const result = await predictBySessionId(sessionId, force);
          sendJson(res, result.ok ? 200 : 400, result);
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/dismiss`,
        handler: async (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
            return;
          }
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          const body = await readJsonBody(req);
          if (!body.ok) {
            sendJson(res, body.status, { ok: false, error: body.message });
            return;
          }
          const sessionId = typeof body.value.sessionId === 'string' ? body.value.sessionId : '';
          const result = dismissSession(sessionId);
          sendJson(res, result.ok ? 200 : 400, result);
        },
      }),
    );

    wctx.effect(() =>
      wctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: `${BASE_PATH}/toggle`,
        handler: async (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
            return;
          }
          if (req.method !== 'POST') {
            sendMethodNotAllowed(res, 'POST');
            return;
          }
          const body = await readJsonBody(req);
          if (!body.ok) {
            sendJson(res, body.status, { ok: false, error: body.message });
            return;
          }
          const next = typeof body.value.enabled === 'boolean' ? body.value.enabled : !enabled;
          const result = await setAutoEnabled(next, true);
          sendJson(res, 200, result);
        },
      }),
    );
  });

  // ---- Slash command: /predict [on | off | clear | status | model ...] ----

  ctx.inject(['commands'], (cctx) => {
    cctx.effect(() =>
      cctx.commands.register({
        name: 'predict',
        description:
          'Predict the next user prompt for this session, switch prediction model, or toggle auto-prediction (on/off/clear/status/model).',
        input: { hint: '[on | off | clear | status | model <id|auto>]' },
        async handler(invocation) {
          const rawArg = String(invocation.rawInput || '').trim();
          const arg = rawArg.toLowerCase();
          const sessionId = invocation.agent.id;

          if (arg === 'on') {
            const res = await setAutoEnabled(true, true);
            const note = res.persistError ? ` (not persisted: ${res.persistError})` : '';
            return { kind: 'success', text: `Next-prompt auto-prediction enabled${note}.` };
          }
          if (arg === 'off') {
            const res = await setAutoEnabled(false, true);
            const note = res.persistError ? ` (not persisted: ${res.persistError})` : '';
            return { kind: 'success', text: `Next-prompt auto-prediction paused${note}.` };
          }
          if (arg === 'clear' || arg === 'dismiss') {
            dismissSession(sessionId);
            return { kind: 'success', text: 'Cleared next-prompt suggestion for this session.' };
          }
          if (arg === 'status') {
            const st = getStatus(sessionId);
            const cur = st.prediction?.text ? ` Current suggestion: "${st.prediction.text}"` : '';
            return {
              kind: 'success',
              text: `Next-prompt auto-prediction is ${st.enabled ? 'on' : 'off'} (model: ${st.configuredModel}).${cur}`,
            };
          }
          if (arg === 'model' || arg.startsWith('model ')) {
            const spec = rawArg.slice(5).trim();
            if (!spec) {
              const cat = await listAvailableModels();
              const ids = cat.groups.flatMap((g) => g.models.map((m) => `${g.provider}/${m.id}`));
              return {
                kind: 'success',
                text: `Current prediction model: ${cat.configuredModel}. Available: ${ids.join(', ')} (or "/predict model auto").`,
              };
            }
            const res = await setModelOverride(spec, true);
            if (!res.ok) {
              return { kind: 'error', text: `Failed to set prediction model: ${res.error}` };
            }
            const note = res.persistError ? ` (not persisted: ${res.persistError})` : '';
            return {
              kind: 'success',
              text: `Next-prompt prediction model set to ${res.configuredModel}${note}.`,
            };
          }
          if (arg !== '') {
            return {
              kind: 'error',
              text: `Unknown argument "${rawArg}". Usage: /predict [on | off | clear | status | model <id|auto>]`,
            };
          }

          const result = await predictBySessionId(sessionId, true, invocation.signal);
          if (!result.ok) {
            return { kind: 'error', text: `Prediction failed: ${result.error}` };
          }
          if (result.entry && result.entry.text) {
            return {
              kind: 'success',
              text: `Predicted next prompt (${result.entry.model}, ${result.entry.latencyMs}ms — press Tab in the empty input box to fill): ${result.entry.text}`,
            };
          }
          return { kind: 'success', text: 'No follow-up prompt suggested for the current conversation.' };
        },
      }),
    );
  });

  // ---- Shared Agent tool exposing the same Host operations ----

  ctx.inject(['tools'], (tctx) => {
    tctx.effect(() =>
      tctx.tools.register({
        name: 'next_prompt_predict',
        description:
          'Inspect or control the Next Prompt Predictor plugin: check status, list available models, configure the dedicated prediction model (or auto), generate a next-prompt suggestion for a session, dismiss the active suggestion, or enable/disable automatic prediction after completed turns.',
        parameters: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: ['status', 'predict', 'dismiss', 'set_enabled', 'set_model', 'list_models'],
              description: 'Operation to perform.',
            },
            session_id: {
              type: 'string',
              description: 'Target session ID. Defaults to the current agent session.',
            },
            enabled: {
              type: 'boolean',
              description: 'Required when action is set_enabled.',
            },
            provider: {
              type: 'string',
              description: 'Optional provider ID when action is set_model.',
            },
            model: {
              type: 'string',
              description: 'Model ID (or "auto" to follow the session model) when action is set_model.',
            },
            force: {
              type: 'boolean',
              description:
                'When action is predict, request a fresh alternative even if one already exists (default true).',
            },
          },
          required: ['action'],
          additionalProperties: false,
        },
        output: {
          schema: {
            type: 'object',
            additionalProperties: true,
          },
          render(_args, value) {
            return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
          },
        },
        async execute(args, exec) {
          const input = args && typeof args === 'object' ? args : {};
          const action = input.action;
          const sessionId =
            typeof input.session_id === 'string' && input.session_id.trim() !== ''
              ? input.session_id.trim()
              : exec.agent?.id || '';

          if (action === 'status') {
            return getStatus(sessionId || undefined);
          }
          if (action === 'list_models') {
            return listAvailableModels();
          }
          if (action === 'set_model') {
            if (input.model === 'auto') {
              return setModelOverride('auto', true);
            }
            return setModelOverride(
              { provider: input.provider || '', model: input.model || '' },
              true,
            );
          }
          if (action === 'predict') {
            return predictBySessionId(sessionId, input.force !== false, exec.signal);
          }
          if (action === 'dismiss') {
            return dismissSession(sessionId);
          }
          if (action === 'set_enabled') {
            if (typeof input.enabled !== 'boolean') {
              return { ok: false, error: 'enabled (boolean) is required for set_enabled' };
            }
            return setAutoEnabled(input.enabled, true);
          }
          return { ok: false, error: `unknown action: ${String(action)}` };
        },
      }),
    );
  });

  // ---- Cleanup on unload ----

  ctx.effect(() => () => {
    disposed = true;
    for (const timer of debounceTimers.values()) clearTimeout(timer);
    debounceTimers.clear();
    for (const active of inFlight.values()) {
      try {
        active.abort.abort(new Error('plugin unloaded'));
      } catch {
        // ignore
      }
    }
    inFlight.clear();
    predictions.clear();
    runSeqBySession.clear();
  });
}
