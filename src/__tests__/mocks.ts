export const MOCK_DATA = {
  cloud: {
    uuid: "uuid-cloud-1",
    name: "Default-Cloud",
    cloud_type: "CLOUD_NSX_T" as any,
  },
  networkprofile: {
    uuid: "uuid-np-l4",
    name: "System-L4-HTTP-HTTPS-Profile",
    l4_protocol: "SYSTEM_L4_PROTOCOL_UDP" as any,
  },
  tenant: {
    uuid: "uuid-tenant-1",
    name: "nsx-alb",
  },
  segroup: {
    uuid: "uuid-segrp-1",
    name: "Default-SecurityGroup",
  },
  pool: {
    uuid: "uuid-pool-1",
    name: "test-pool",
    tenant_ref: "UUID:uuid-tenant-1",
    network_ref: "network-ref",
    port: 443,
    ip_selection_scheme: "CUSTOM_IP_SELECTION_SCHEME_CUSTOM_PORT_V2" as any,
    members: [
      { host: { ip: { type: "V4" as any, address: "10.0.0.10" } }, port: 443 },
    ],
  },
  virtualservice: {
    uuid: "uuid-vs-1",
    name: "test-vs",
    tenant_ref: "UUID:uuid-tenant-1",
    application_persistence_profile_ref: "UUID:hawk-session-id-profile",
  },
} as const;
