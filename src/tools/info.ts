import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AvIClient } from "../client.js";
import { z } from "zod";

export function registerTools(server: McpServer, client: AvIClient) {
  server.tool(
    "list_clouds",
    "List all clouds configured on the NSX ALB controller.",
    {},
    async () => {
      const resp = await client.get<{ results: unknown[] }>("/cloud");
      return {
        content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }],
      };
    }
  );

  server.tool(
    "list_tenants",
    "List all tenants configured on the NSX ALB controller.",
    {},
    async () => {
      const resp = await client.get<{ results: unknown[] }>("/tenant");
      return {
        content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }],
      };
    }
  );

  server.tool(
    "get_controller_status",
    "Check NSX ALB controller connectivity and basic status.",
    {},
    async () => {
      try {
        const resp = await client.get<{ count: number }>("/vsvip");
        return {
          content: [{
            type: "text",
            text: JSON.stringify({ connected: true, message: "Controller is reachable", vsvip_count: resp?.count ?? 0 }, null, 2),
          }],
        };
      } catch (err) {
        return {
          content: [{
            type: "text",
            text: JSON.stringify({ connected: false, error: err instanceof Error ? err.message : String(err) }, null, 2),
          }],
        };
      }
    }
  );

  server.tool(
    "list_application_profiles",
    "List application profiles on the NSX ALB. Optionally filter by type (e.g. L7, L4).",
    {
      profile_type: z.string().optional().describe("Filter by profile type (e.g. PROFILE_TYPE_L7, PROFILE_TYPE_L4)"),
    },
    async ({ profile_type }) => {
      let path = "/applicationprofile";
      if (profile_type) {
        path += `?profile_type=${encodeURIComponent(profile_type)}`;
      }
      const resp = await client.get<{ results: unknown[] }>(path);
      return {
        content: [{ type: "text", text: JSON.stringify(resp?.results ?? [], null, 2) }],
      };
    }
  );
}
