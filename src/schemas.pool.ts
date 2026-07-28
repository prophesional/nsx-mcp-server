import { z } from "zod";

export const PoolCreateSchema = z.object({
  name: z.string().describe("Pool name"),
  cloud_config_cnf: z.object({
    cloud_uuid: z.string().describe("Cloud UUID for the pool"),
  }).describe("Cloud configuration with cloud_uuid"),
  tenant: z.string().optional().describe("Tenant name (default or custom)"),
  vrf_context_ref: z.string().describe("VRF context reference path"),
  members: z.array(z.object({
    ip_addr: z.string().describe("Backend server IP address"),
    port: z.number().describe("Backend server port"),
  })).min(1).describe("List of pool member backend servers"),
  port: z.number().describe("Pool service port"),
  lb_algorithm: z.string().optional().describe("Load balancing algorithm, e.g. LB_ALGORITHM_ROUND_ROBIN"),
  max_connections: z.number().optional().describe("Maximum connections per member"),
  enabled: z.boolean().optional().describe("Whether the pool is enabled after creation"),
});

export const PoolUpdateSchema = z.object({
  uuid: z.string().describe("Pool UUID"),
  name: z.string().optional(),
  port: z.number().optional(),
  lb_algorithm: z.string().optional(),
  max_connections: z.number().optional(),
  enabled: z.boolean().optional(),
}).strict();

export const AddPoolMemberSchema = z.object({
  pool_uuid: z.string().describe("Pool UUID"),
  ip_addr: z.string().describe("Backend server IP address to add"),
  port: z.number().describe("Backend server port"),
});

export const RemovePoolMemberSchema = z.object({
  pool_uuid: z.string().describe("Pool UUID"),
  ip_addr: z.string().describe("Backend server IP address to remove"),
  port: z.number().describe("Backend server port"),
});
