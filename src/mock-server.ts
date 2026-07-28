/**
 * Mock NSX ALB REST API server for local MCP tool testing.
 *
 * Simulates the Avi/NSX ALB REST endpoints with in-memory data,
 * so the MCP server can be tested via the inspector without a real controller.
 *
 * Start:  npm run mock-server
 *        (listens on http://localhost:8444)
 *
 * Then configure env vars:
 *   NSX_ALB_HOST=http://localhost:8444
 *   NSX_ALB_USERNAME=any
 *   NSX_ALB_PASSWORD=any
 *   NSX_ALB_SKIP_TLS=1
 */

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { MOCK_DATA } from "./mocks";

type ResourceStore = Record<string, unknown[]>;

// Flattened path lookup  e.g. "virtualservice" -> array of objects
const store: ResourceStore = {
  cloud: [MOCK_DATA.cloud],
  networkprofile: [MOCK_DATA.networkprofile],
  tenant: [MOCK_DATA.tenant],
  securitygroup: [MOCK_DATA.segroup],
  pool: [MOCK_DATA.pool],
  virtualservice: [MOCK_DATA.virtualservice],
};

function jsonResponse(res: ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function wrapList(items: unknown[]) {
  return { count: items.length, results: items };
}

function parseUrl(pathname?: string | null) {
  if (!pathname) return { path: "", query: {} as Record<string, string> };
  const [rawPath, rawQs = ""] = pathname.split("?");
  const query: Record<string, string> = {};
  for (const p of rawQs.split("&")) {
    const [k, ...v] = p.split("=");
    if (k) query[k] = (v.join("=") || "").replace(/\+/g, " ");
  }
  return { path: rawPath.replace(/^\//, ""), query };
}

const server = createServer((req: IncomingMessage, res: ServerResponse) => {
  const { path, query } = parseUrl(req.url);

  // ── Info endpoints ──────────────────────────────────────
  if (path === "version") {
    return jsonResponse(res, 200, {
      version: {
        major_version: 2064938846,
        minor_version: 0,
        revision: "25.1.1",
        build_number: 2431628,
        enterprise_install_uuid: "uuid-enterprise-1",
        enterprise_name: "NSX-ALB-Controller",
        is_cloud_hosted: false,
      },
    });
  }

  if (path === "node") {
    return jsonResponse(res, 200, wrapList([
      { fqdn: "nsx-alb-controller" },
    ]));
  }

  // ── GET list with optional search_text / name / uuid filter ──
  if (req.method === "GET" && store[path]) {
    let items = [...store[path]]!;

    if (query.search_text) {
      const t = query.search_text.toLowerCase();
      items = items.filter(
        (i: any) => i?.name?.toLowerCase().includes(t)
      );
    }
    if (query.name) {
      items = items.filter((i: any) => i?.name === query.name);
    }
    if (query.uuid) {
      items = items.filter((i: any) => i?.uuid === query.uuid);
    }

    return jsonResponse(res, 200, wrapList(items));
  }

  // ── GET single by uuid path:  /api/virtualservice/UUID:xxx  or  /api/virtualservice/xxx
  if (req.method === "GET") {
    const segs = path.split("/");
    if (segs.length === 2 && store[segs[0]]) {
      const idRaw = segs[1]?.replace(/^UUID:/, "");
      const item = store[segs[0]]?.find(
        (i: any) => i?.uuid === idRaw || i?.uuid?.includes(idRaw!) || i?.name === idRaw
      );
      if (item) return jsonResponse(res, 200, item);
      return jsonResponse(res, 404, { msg: "Not found" });
    }
  }

  // ── POST (create) ───────────────────────────────────────
  if (req.method === "POST") {
    const segs = path.split("/");
    const bodyParts: Buffer[] = [];
    for await (const chunk of req) bodyParts.push(chunk);
    try {
      const body = JSON.parse(Buffer.concat(bodyParts).toString());
      const resourceType = segs[0];
      if (!store[resourceType]) store[resourceType] = [];
      const uuid = `uuid-${resourceType}-${Date.now()}`;
      const created = { ...body, uuid };
      store[resourceType].push(created);
      return jsonResponse(res, 201, wrapList([created]));
    } catch {
      return jsonResponse(res, 400, { msg: "Invalid JSON" });
    }
  }

  // ── PUT / PATCH (update) ────────────────────────────────
  if (req.method === "PUT" || req.method === "PATCH") {
    const segs = path.split("/");
    const bodyParts: Buffer[] = [];
    for await (const chunk of req) bodyParts.push(chunk);
    try {
      const body = JSON.parse(Buffer.concat(bodyParts).toString());
      const resourceType = segs[0]!;
      const idRaw = segs[1]?.replace(/^UUID:/, "");
      const idx = store[resourceType]!.findIndex(
        (i: any) => i?.uuid === idRaw || i?.uuid?.includes(idRaw!)
      );
      if (idx === -1) return jsonResponse(res, 404, { msg: "Not found" });
      Object.assign(store[resourceType]![idx]!, body);
      return jsonResponse(res, 200, store[resourceType]![idx]!);
    } catch {
      return jsonResponse(res, 400, { msg: "Invalid JSON" });
    }
  }

  // ── DELETE ──────────────────────────────────────────────
  if (req.method === "DELETE") {
    const segs = path.split("/");
    const resourceType = segs[0]!;
    const idRaw = segs[1]?.replace(/^UUID:/, "");
    const idx = store[resourceType]!.findIndex(
      (i: any) => i?.uuid === idRaw || i?.uuid?.includes(idRaw!)
    );
    if (idx === -1) return jsonResponse(res, 404, { msg: "Not found" });
    store[resourceType]!.splice(idx, 1);
    return jsonResponse(res, 204, null);
  }

  // ── Fallback ────────────────────────────────────────────
  jsonResponse(res, 404, { msg: `Unknown endpoint: ${req.method} /api/${path}` });
});

const PORT = 8444;
server.listen(PORT, () => {
  console.log(`[mock-nsx-alb] Listening on http://localhost:${PORT}`);
  console.log(`[mock-nsx-alb] Seed data:`);
  for (const [k, v] of Object.entries(store)) {
    console.log(`  ${k}: ${(v as any[]).length} item(s)`);
  }
});
