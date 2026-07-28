import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_vsvips",
    "List VSVIPs. Optionally filter by IP address.",
    {
      ip_address: z.string().optional().describe("Filter by VIP IP address"),
    },
    async ({ ip_address }) => {
      const params = new URLSearchParams();
      if (ip_address) params.append("vip", ip_address);
      const resp = await client.get<{ results: unknown[] }>(`/vsvip?${params.toString()}`);
      return { content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }] };
    }
  );

  server.tool(
    "get_vsvip",
    "Get a VSVIP by its UUID or name.",
    {
      uuid: z.string().optional().describe("VSVIP UUID"),
      name: z.string().optional().describe("VSVIP name"),
    },
    async ({ uuid, name }) => {
      if (uuid) {
        const resp = await client.get<unknown>(`/vsvip/${encodeURIComponent(uuid)}`);
        return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
      }
      if (name) {
        const resp = await client.get<{ results: unknown[] }>(`/vsvip?search_text=${encodeURIComponent(name)}`);
        const match = resp?.results?.find((v: any) => v?.name === name);
        if (!match) return { content: [{ type: "text", text: `VSVIP '${name}' not found.` }] };
        return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
      }
      return { content: [{ type: "text", text: "Provide either uuid or name." }] };
    }
  );

  server.tool(
    "create_vsvip",
    "Create a new VSVIP for use by virtual services. Requires cloud_uuid, network UUID, and IP subnet.",
    {
      name: z.string().describe("VSVIP name"),
      tenant: z.string().optional().describe("Tenant name"),
      cloud_uuid: z.string().describe("Cloud UUID"),
      ip_address: z.string().describe("IP address (or CIDR prefix) for the VIP"),
      network_uuid: z.string().describe("Network UUID from the cloud config"),
    },
    async (input) => {
      const body: Record<string, unknown> = {
        name: input.name,
        vip: [{ ip: { addr: input.ip_address }, type: "VIP_TYPE_STATIC" }],
      };
      if (input.tenant) body.tenant = `/api/tenant/${input.tenant}`;

      const cloudResp = await client.get<unknown>(`/cloud/${encodeURIComponent(input.cloud_uuid)}/networks`);
      const networkItem = Array.isArray(cloudResp)
        ? cloudResp.find((n: any) => n.uuid === input.network_uuid)
        : undefined;
      if (!networkItem) {
        return { content: [{ type: "text", text: `Network ${input.network_uuid} not found in cloud ${input.cloud_uuid}` }] };
      }

      body.config_dn = ((networkItem as any).config_dn ?? []);
      const resp = await client.post<unknown>("/vsvip", body);
      return { content: [{ type: "text", text: JSON.stringify(resp, null, 2) }] };
    }
  );

  server.tool(
    "delete_vsvip",
    "Delete a VSVIP by its UUID.",
    {
      uuid: z.string().describe("VSVIP UUID"),
    },
    async ({ uuid }) => {
      await client.delete(`/vsvip/${encodeURIComponent(uuid)}`);
      return { content: [{ type: "text", text: `VSVIP ${uuid} deleted successfully.` }] };
    }
  );
}
