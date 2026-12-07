import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Deps, JsonResult, StreamResult } from './handlers.js';

export type NodeRequest = IncomingMessage & { body?: unknown };

const MAX_BODY_BYTES = 256 * 1024;

/** Vercel and express.json() pre-parse the body; plain Node does not. */
export async function readJsonBody(req: NodeRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
    return req.body;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
    size += buf.length;
    if (size > MAX_BODY_BYTES) throw new Error('Request body too large');
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function envDeps(): Deps {
  return { env: process.env };
}

type Handler = (body: unknown, req: NodeRequest) => Promise<JsonResult | StreamResult> | JsonResult | StreamResult;

/** Wrap a framework-agnostic handler as a Node (req, res) function usable by Vercel and Express. */
export function nodeRoute(method: 'GET' | 'POST', handler: Handler) {
  return async (req: NodeRequest, res: ServerResponse): Promise<void> => {
    if (req.method !== method) {
      res.setHeader('Allow', method);
      sendJson(res, 405, { error: `Use ${method}` });
      return;
    }
    let body: unknown = {};
    if (method === 'POST') {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { error: `Invalid JSON body: ${err instanceof Error ? err.message : String(err)}` });
        return;
      }
    }
    try {
      const result = await handler(body, req);
      if (result.kind === 'json') {
        sendJson(res, result.status, result.body);
        return;
      }
      const controller = new AbortController();
      res.on('close', () => {
        if (!res.writableEnded) controller.abort();
      });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      await result.run((e) => {
        if (!res.writableEnded) res.write(`${JSON.stringify(e)}\n`);
      }, controller.signal);
      if (!res.writableEnded) res.end();
    } catch (err) {
      console.error('[api] handler failed', err);
      if (!res.headersSent) sendJson(res, 500, { error: 'Internal server error' });
      else if (!res.writableEnded) res.end();
    }
  };
}
