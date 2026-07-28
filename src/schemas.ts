import { z } from "zod";

export const VirtualServiceCreateSchema = z.object({
  name: z.string().describe("Virtual service name"),
  cloud_config_cnf: z.object({
    cloud_uuid: z.string().describe("Cloud UUID for the virtual service"),
  }).describe("Cloud configuration with cloud_uuid"),
  tenant: z.string().optional().describe("Tenant name (default or custom)"),
  vrf_context_ref: z.string().describe("VRF context reference path, e.g. admin/vrf/global-default"),
  application_profile_ref: z.string().describe("Application profile reference, e.g. admin/system:System-HTTP"),
  ports: z.array(z.number()).describe("Service listener ports"),
  http_port: z.number().optional().describe("HTTP port (use with HTTP profiles)"),
  https_port: z.number().optional().describe("HTTPS port (use with HTTPS profiles)"),
  enabled: z.boolean().optional().describe("Whether the VS is enabled after creation"),
  pools: z.array(z.object({ ref: z.string() })).optional().describe("Pool references to attach"),
});

export const VirtualServiceUpdateSchema = z.object({
  uuid: z.string().describe("Virtual service UUID"),
  name: z.string().optional(),
  enabled: z.boolean().optional(),
  ports: z.array(z.number()).optional(),
  http_port: z.number().optional(),
  https_port: z.number().optional(),
  application_profile_ref: z.string().optional(),
  vrf_context_ref: z.string().optional(),
  pools: z.array(z.object({ ref: z.string() })).optional(),
}).strict();
