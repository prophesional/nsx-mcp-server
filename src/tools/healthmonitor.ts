import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_health_monitors",
    "List health monitors. Optionally filter by protocol type (e.g. HTTP, PING, TCP).",
    {
      type: z.string().optional().describe("Filter by monitor type"),
      tenant: z.string().optional().describe("Filter by tenant name"),
    },
    async ({ type, tenant }) => {
      const params = new URLSearchParams();
      if (type) params.append("type", type);
      if (tenant) params.append("tenant_ref", `/api/tenant/${encodeURIComponent(tenant)}`);
      const resp = await client.get<{ results: unknown[] }>(`/healthmonitor?${params.toString()}`);
      return { content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }] };
    }
  );

  server.tool(
    "get_health_monitor",
    "Get a health monitor by its UUID or name.",
    {
      uuid: z.string().optional().describe("Health monitor UUID"),
      name: z.string().optional().describe("Health monitor name"),
    },
    async ({ uuid, name }) => {
      if (uuid) {
        const resp = await client.get<unknown>(`/healthmonitor/${encodeURIComponent(uuid)}`);
        return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
      }
      if (name) {
        const resp = await client.get<{ results: unknown[] }>(`/healthmonitor?search_text=${encodeURIComponent(name)}`);
        const match = resp?.results?.find((h: any) => h?.name === name);
        if (!match) return { content: [{ type: "text", text: `Health monitor '${name}' not found.` }] };
        return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
      }
      return { content: [{ type: "text", text: "Provide either uuid or name." }] };
    }
  );

  server.tool(
    "create_health_monitor",
    "Create a new health monitor (PING, TCP, HTTP, HTTPS, etc.).",
    {
      name: z.string().describe("Monitor name"),
      tenant: z.string().optional().describe("Tenant name"),
      type: z.string().optional().describe("Monitor protocol type (e.g. PING, TCP, HTTP, HTTPS, CUSTOM_HTTP)"),
      interval: z.number().optional().describe("Check interval in seconds"),
      timeout: z.number().optional().describe("Timeout per check in seconds"),
      threshold: z.number().optional().describe("Consecutive failures before marking unhealthy"),
    },
    async (input) => {
      const body: Record<string, unknown> = { name: input.name };
      if (input.tenant) body.tenant = `/api/tenant/${input.tenant}`;
      if (input.type) body.type = input.type;
      if (input.interval !== undefined) body.interval = input.interval;
      if (input.timeout !== undefined) body.timeout = input.timeout;
      if (input.threshold !== undefined) body.threshold = input.threshold;

      const resp = await client.post<unknown>("/healthmonitor", body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "update_health_monitor",
    "Update an existing health monitor. Only provided fields will be changed.",
    {
      uuid: z.string().describe("Health monitor UUID"),
      type: z.string().optional(),
      interval: z.number().optional(),
      timeout: z.number().optional(),
      threshold: z.number().optional(),
      is_active: z.boolean().optional(),
    },
    async (input) => {
      const current = await client.get<Record<string, unknown>>(`/healthmonitor/${encodeURIComponent(input.uuid)}`);
      const body = { ...current };
      if (input.type !== undefined) body.type = input.type;
      if (input.interval !== undefined) body.interval = input.interval;
      if (input.timeout !== undefined) body.timeout = input.timeout;
      if (input.threshold !== undefined) body.threshold = input.threshold;
      if (input.is_active !== undefined) body.is_active = input.is_active;

      const resp = await client.put<unknown>(`/healthmonitor/${encodeURIComponent(input.uuid)}`, body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "delete_health_monitor",
    "Delete a health monitor by its UUID.",
    {
      uuid: z.string().describe("Health monitor UUID"),
    },
    async ({ uuid }) => {
      await client.delete(`/healthmonitor/${encodeURIComponent(uuid)}`);
      return { content: [{ type: "text", text: `Health monitor ${uuid} deleted successfully.` }] };
    }
  );
}
