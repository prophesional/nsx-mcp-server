import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AvIClient } from "./client.js";
import * as info from "./tools/info.js";
import * as virtualservice from "./tools/virtualservice.js";
import * as pool from "./tools/pool.js";
import * as healthmonitor from "./tools/healthmonitor.js";
import * as vsvip from "./tools/vsvip.js";
import * as poolgroup from "./tools/poolgroup.js";

function main() {
  const host = process.env.NSX_ALB_HOST;
  const username = process.env.NSX_ALB_USERNAME;
  const password = process.env.NSX_ALB_PASSWORD;

  if (!host || !username || !password) {
    process.stderr.write(
      "ERROR: Required environment variables NSX_ALB_HOST, NSX_ALB_USERNAME, and NSX_ALB_PASSWORD must be set.\n"
    );
    process.exit(1);
  }

  if (process.env.NSX_ALB_SKIP_TLS === "1") {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    process.stderr.write("WARNING: TLS verification disabled.\n");
  }

  const client = new AvIClient(host, username, password);
  process.stderr.write(`Connecting to NSX ALB at ${host}...\n`);

  const server = new McpServer({
    name: "nsx-alb",
    version: "1.0.0",
  });

  // Register tools
  info.registerTools(server, client);
  virtualservice.registerTools(server, client);
  pool.registerTools(server, client);
  healthmonitor.registerTools(server, client);
  vsvip.registerTools(server, client);
  poolgroup.registerTools(server, client);

  const transport = new StdioServerTransport();
  server.connect(transport).then(() => {
    process.stderr.write("NSX ALB MCP server running on stdio.\n");
  });
}

main();
