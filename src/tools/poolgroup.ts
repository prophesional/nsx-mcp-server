import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_pool_groups",
    "List pool groups. Optionally filter by tenant.",
    {
      tenant: z.string().optional().describe("Filter by tenant name"),
    },
    async ({ tenant }) => {
      const params = new URLSearchParams();
      if (tenant) params.append("tenant_ref", `/api/tenant/${encodeURIComponent(tenant)}`);
      const resp = await client.get<{ results: unknown[] }>(`/poolgroup?${params.toString()}`);
      return { content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }] };
    }
  );

  server.tool(
    "get_pool_group",
    "Get a pool group by its UUID or name.",
    {
      uuid: z.string().optional().describe("Pool group UUID"),
      name: z.string().optional().describe("Pool group name"),
    },
    async ({ uuid, name }) => {
      if (uuid) {
        const resp = await client.get<unknown>(`/poolgroup/${encodeURIComponent(uuid)}`);
        return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
      }
      if (name) {
        const resp = await client.get<{ results: unknown[] }>(`/poolgroup?search_text=${encodeURIComponent(name)}`);
        const match = resp?.results?.find((pg: any) => pg?.name === name);
        if (!match) return { content: [{ type: "text", text: `Pool group '${name}' not found.` }] };
        return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
      }
      return { content: [{ type: "text", text: "Provide either uuid or name." }] };
    }
  );

  server.tool(
    "create_pool_group",
    "Create a new pool group with member pools.",
    {
      name: z.string().describe("Pool group name"),
      tenant: z.string().optional().describe("Tenant name"),
      selection_criteria: z.string().optional().describe("Selection criteria (e.g. PG_MEMBER_SELECTION_MAX_AVAILABLE)"),
      pool_refs: z.array(z.string()).min(1).describe("List of pool UUIDs to include"),
    },
    async (input) => {
      const body: Record<string, unknown> = {
        name: input.name,
        pools: input.pool_refs.map((ref) => ({ ref: `/api/pool/${ref}` })),
      };
      if (input.tenant) body.tenant = `/api/tenant/${input.tenant}`;
      if (input.selection_criteria) body.selection_criteria = input.selection_criteria;

      const resp = await client.post<unknown>("/poolgroup", body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "update_pool_group_pools",
    "Update the pool membership of an existing pool group.",
    {
      uuid: z.string().describe("Pool group UUID"),
      add_pool_refs: z.array(z.string()).optional().describe("Pool UUIDs to add"),
      remove_pool_refs: z.array(z.string()).optional().describe("Pool UUIDs to remove"),
    },
    async (input) => {
      const raw = await client.get<unknown>(`/poolgroup/${encodeURIComponent(input.uuid)}`);
      if (typeof raw !== "object" || raw === null) {
        return { content: [{ type: "text", text: `Pool group ${input.uuid} not found.` }] };
      }
      const current = raw as Record<string, unknown> & { pools?: Array<{ ref: string }> };
      const existingPools: string[] = Array.isArray(current.pools)
        ? current.pools.map((p) => p.ref ?? "")
        : [];

      if (input.add_pool_refs) {
        for (const ref of input.add_pool_refs) {
          const fullRef = `/api/pool/${ref}`;
          if (!existingPools.includes(fullRef)) {
            existingPools.push(fullRef);
          }
        }
      }

      if (input.remove_pool_refs) {
        for (const ref of input.remove_pool_refs) {
          const fullRef = `/api/pool/${ref}`;
          current.pools = (current.pools ?? []).filter((p) => p.ref !== fullRef);
        }
      }

      if (!input.remove_pool_refs) {
        current.pools = existingPools.map((r) => ({ ref: r }));
      }

      const resp = await client.put<unknown>(`/poolgroup/${encodeURIComponent(input.uuid)}`, current);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "delete_pool_group",
    "Delete a pool group by its UUID.",
    {
      uuid: z.string().describe("Pool group UUID"),
    },
    async ({ uuid }) => {
      await client.delete(`/poolgroup/${encodeURIComponent(uuid)}`);
      return { content: [{ type: "text", text: `Pool group ${uuid} deleted successfully.` }] };
    }
  );
}
