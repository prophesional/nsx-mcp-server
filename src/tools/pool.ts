import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";
import { PoolCreateSchema, PoolUpdateSchema, AddPoolMemberSchema, RemovePoolMemberSchema } from "../schemas.pool.js";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_pools",
    "List pools on the NSX ALB. Optionally filter by tenant name or cloud UUID.",
    {
      tenant: z.string().optional().describe("Filter by tenant name"),
      cloud_uuid: z.string().optional().describe("Filter by cloud UUID"),
    },
    async ({ tenant, cloud_uuid }) => {
      const params = new URLSearchParams();
      if (tenant) params.append("tenant_ref", `/api/tenant/${encodeURIComponent(tenant)}`);
      const resp = await client.get<{ count: number; results: unknown[] }>(`/pool?${params.toString()}`);
      let results = resp?.results ?? [];
      if (cloud_uuid) {
        results = results.filter((p: any) => p?.cloud_config_cnf?.cloud_uuid === cloud_uuid);
      }
      return {
        content: [{ type: "text", text: JSON.stringify({ count: results.length, results }, null, 2) }],
      };
    }
  );

  server.tool(
    "get_pool",
    "Get a pool by its UUID or name.",
    {
      uuid: z.string().optional().describe("Pool UUID"),
      name: z.string().optional().describe("Pool name"),
    },
    async ({ uuid, name }) => {
      if (uuid) {
        const resp = await client.get<unknown>(`/pool/${encodeURIComponent(uuid)}`);
        return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
      }
      if (name) {
        const resp = await client.get<{ results: unknown[] }>(`/pool?search_text=${encodeURIComponent(name)}`);
        const match = resp?.results?.find((p: any) => p?.name === name);
        if (!match) return { content: [{ type: "text", text: `Pool '${name}' not found.` }] };
        return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
      }
      return { content: [{ type: "text", text: "Provide either uuid or name." }] };
    }
  );

  server.tool(
    "create_pool",
    "Create a new pool on the NSX ALB. Requires at least one member.",
    PoolCreateSchema.shape,
    async (input) => {
      const parsed = PoolCreateSchema.parse(input);
      const body: Record<string, unknown> = {
        name: parsed.name,
        cloud_config_cnf: parsed.cloud_config_cnf,
        vrf_context_ref: parsed.vrf_context_ref,
        port: parsed.port,
        members: parsed.members.map((m) => ({ ip: { addr: m.ip_addr }, port: m.port })),
      };
      if (parsed.tenant) body.tenant = `/api/tenant/${parsed.tenant}`;
      if (parsed.lb_algorithm) body.lb_algorithm = parsed.lb_algorithm;
      if (parsed.max_connections !== undefined) body.max_connections = parsed.max_connections;
      if (parsed.enabled !== undefined) body.enabled = parsed.enabled;

      const resp = await client.post<unknown>("/pool", body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "update_pool",
    "Update an existing pool. Only provided fields will be changed.",
    PoolUpdateSchema.shape,
    async (input) => {
      const parsed = PoolUpdateSchema.parse(input);
      const current = await client.get<Record<string, unknown>>(`/pool/${encodeURIComponent(parsed.uuid)}`);
      const body = { ...current };

      if (parsed.name !== undefined) body.name = parsed.name;
      if (parsed.port !== undefined) body.port = parsed.port;
      if (parsed.lb_algorithm !== undefined) body.lb_algorithm = parsed.lb_algorithm;
      if (parsed.max_connections !== undefined) body.max_connections = parsed.max_connections;
      if (parsed.enabled !== undefined) body.enabled = parsed.enabled;

      const resp = await client.put<unknown>(`/pool/${encodeURIComponent(parsed.uuid)}`, body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "delete_pool",
    "Delete a pool by its UUID.",
    {
      uuid: z.string().describe("Pool UUID"),
    },
    async ({ uuid }) => {
      await client.delete(`/pool/${encodeURIComponent(uuid)}`);
      return { content: [{ type: "text", text: `Pool ${uuid} deleted successfully.` }] };
    }
  );

  server.tool(
    "add_pool_member",
    "Add a backend member to an existing pool.",
    AddPoolMemberSchema.shape,
    async (input) => {
      const parsed = AddPoolMemberSchema.parse(input);
      const current = await client.get<Record<string, unknown>>(`/pool/${encodeURIComponent(parsed.pool_uuid)}`);
      const members: unknown[] = Array.isArray(current?.members) ? [...current.members] : [];
      members.push({ ip: { addr: parsed.ip_addr }, port: parsed.port });
      (current as Record<string, unknown>).members = members;

      const resp = await client.put<unknown>(`/pool/${encodeURIComponent(parsed.pool_uuid)}`, current);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "remove_pool_member",
    "Remove a backend member from an existing pool by IP address and port.",
    RemovePoolMemberSchema.shape,
    async (input) => {
      const parsed = RemovePoolMemberSchema.parse(input);
      const current = await client.get<Record<string, unknown>>(`/pool/${encodeURIComponent(parsed.pool_uuid)}`);
      const members: Array<{ ip?: { addr?: string }; port?: number }> = Array.isArray(current?.members) ? [...current.members] : [];
      const filtered = members.filter((m) => !(m.ip?.addr === parsed.ip_addr && m.port === parsed.port));
      if (filtered.length === members.length) {
        return { content: [{ type: "text", text: `Member ${parsed.ip_addr}:${parsed.port} not found in pool.` }] };
      }
      (current as Record<string, unknown>).members = filtered;

      const resp = await client.put<unknown>(`/pool/${encodeURIComponent(parsed.pool_uuid)}`, current);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );
}
