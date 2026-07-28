import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";
import { VirtualServiceCreateSchema, VirtualServiceUpdateSchema } from "../schemas.js";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_virtual_services",
    "List virtual services on the NSX ALB. Optionally filter by tenant name or cloud UUID.",
    {
      tenant: z.string().optional().describe("Filter by tenant name"),
      cloud_uuid: z.string().optional().describe("Filter by cloud UUID"),
    },
    async ({ tenant, cloud_uuid }) => {
      const params = new URLSearchParams();
      if (tenant) params.append("tenant_ref", `/api/tenant/${encodeURIComponent(tenant)}`);
      const resp = await client.get<{ count: number; results: unknown[] }>(`/virtualservice?${params.toString()}`);
      let results = resp?.results ?? [];
      if (cloud_uuid) {
        results = results.filter((vs: any) => vs?.cloud_config_cnf?.cloud_uuid === cloud_uuid);
      }
      return {
        content: [{ type: "text", text: JSON.stringify({ count: results.length, results }, null, 2) }],
      };
    }
  );

  server.tool(
    "get_virtual_service",
    "Get a virtual service by its UUID or name.",
    {
      uuid: z.string().optional().describe("Virtual service UUID"),
      name: z.string().optional().describe("Virtual service name"),
    },
    async ({ uuid, name }) => {
      if (uuid) {
        const resp = await client.get<unknown>(`/virtualservice/${encodeURIComponent(uuid)}`);
        return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
      }
      if (name) {
        const resp = await client.get<{ results: unknown[] }>(`/virtualservice?search_text=${encodeURIComponent(name)}`);
        const match = resp?.results?.find((vs: any) => vs?.name === name);
        if (!match) return { content: [{ type: "text", text: `Virtual service '${name}' not found.` }] };
        return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
      }
      return { content: [{ type: "text", text: "Provide either uuid or name." }] };
    }
  );

  server.tool(
    "create_virtual_service",
    "Create a new virtual service on the NSX ALB.",
    VirtualServiceCreateSchema.shape,
    async (input) => {
      const parsed = VirtualServiceCreateSchema.parse(input);
      const body: Record<string, unknown> = {
        name: parsed.name,
        cloud_config_cnf: parsed.cloud_config_cnf,
        vrf_context_ref: parsed.vrf_context_ref,
        application_profile_ref: parsed.application_profile_ref,
        ports: parsed.ports,
      };
      if (parsed.tenant) body.tenant = `/api/tenant/${parsed.tenant}`;
      if (parsed.http_port !== undefined) body.http_port = parsed.http_port;
      if (parsed.https_port !== undefined) body.https_port = parsed.https_port;
      if (parsed.enabled !== undefined) body.enabled = parsed.enabled;
      if (parsed.pools) body.pools = parsed.pools;

      const resp = await client.post<unknown>("/virtualservice", body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "update_virtual_service",
    "Update an existing virtual service. Only provided fields will be changed.",
    VirtualServiceUpdateSchema.shape,
    async (input) => {
      const parsed = VirtualServiceUpdateSchema.parse(input);
      const current = await client.get<Record<string, unknown>>(`/virtualservice/${encodeURIComponent(parsed.uuid)}`);
      const body = { ...current };

      if (parsed.name !== undefined) body.name = parsed.name;
      if (parsed.enabled !== undefined) body.enabled = parsed.enabled;
      if (parsed.ports !== undefined) body.ports = parsed.ports;
      if (parsed.http_port !== undefined) body.http_port = parsed.http_port;
      if (parsed.https_port !== undefined) body.https_port = parsed.https_port;
      if (parsed.application_profile_ref !== undefined) body.application_profile_ref = parsed.application_profile_ref;
      if (parsed.vrf_context_ref !== undefined) body.vrf_context_ref = parsed.vrf_context_ref;
      if (parsed.pools !== undefined) body.pools = parsed.pools;

      const resp = await client.put<unknown>(`/virtualservice/${encodeURIComponent(parsed.uuid)}`, body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "delete_virtual_service",
    "Delete a virtual service by its UUID.",
    {
      uuid: z.string().describe("Virtual service UUID"),
    },
    async ({ uuid }) => {
      await client.delete(`/virtualservice/${encodeURIComponent(uuid)}`);
      return { content: [{ type: "text", text: `Virtual service ${uuid} deleted successfully.` }] };
    }
  );
}
