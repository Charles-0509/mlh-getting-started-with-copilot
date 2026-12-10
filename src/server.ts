import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ActivityStore } from "./activities.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = resolve(__dirname, "../public");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf-8").trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export function createAppServer(store = new ActivityStore()) {
  return createServer(async (req, res) => {
    const method = req.method ?? "GET";
    const url = new URL(req.url ?? "/", "http://localhost");

    if (method === "GET" && url.pathname === "/api/activities") {
      const category = url.searchParams.get("category") ?? undefined;
      const q = url.searchParams.get("q") ?? undefined;
      sendJson(res, 200, {
        activities: store.list({ category, q }),
        stats: store.stats(),
      });
      return;
    }

    const signupMatch = /^\/api\/activities\/([a-z0-9-]+)\/signup$/.exec(url.pathname);
    if (signupMatch) {
      const slug = signupMatch[1];

      if (method === "POST") {
        try {
          const body = await readJsonBody(req);
          const email = typeof body.email === "string" ? body.email : "";
          const result = store.signup(slug, email);
          sendJson(res, result.status, result);
        } catch {
          sendJson(res, 400, { ok: false, status: 400, message: "Invalid JSON payload." });
        }
        return;
      }

      if (method === "DELETE") {
        const email = url.searchParams.get("email") ?? "";
        const result = store.unregister(slug, email);
        sendJson(res, result.status, result);
        return;
      }
    }

    if (method === "GET") {
      const requested = url.pathname === "/" ? "/index.html" : url.pathname;
      const safePath = resolve(PUBLIC_DIR, `.${requested}`);
      if (!safePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      try {
        const file = await readFile(safePath);
        const type = MIME_TYPES[extname(safePath)] ?? "application/octet-stream";
        res.writeHead(200, { "content-type": type });
        res.end(file);
        return;
      } catch {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
    }

    res.writeHead(405);
    res.end("Method Not Allowed");
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const server = createAppServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Mergington High School Activities running at http://127.0.0.1:${port}`);
  });
}
