export interface ApiResponse<T = unknown> {
  count: number;
  results: T[];
}

// --- Base resource ---
export interface AvResource {
  uuid?: string;
  name: string;
  tenant?: string;
}

// --- Cloud ---
export interface Cloud {
  uuid: string;
  name: string;
  cloud_type: string;
  enabled: boolean;
}

// --- Tenant ---
export interface Tenant {
  uuid: string;
  name: string;
}

// --- ApplicationProfile ---
export interface ApplicationProfile {
  uuid: string;
  name: string;
  profile_type: string;
  tenant_ref?: string;
}

// --- VirtualService ---
export interface VirtualService extends AvResource {
  cloud_config_cnf?: { cloud_uuid?: string };
  vrf_context_ref?: string;
  enabled?: boolean;
  ports?: number[];
  application_profile_ref?: string;
  http_port?: number;
  https_port?: number;
  auto_lock_writers?: boolean;
  enable_spill_mode?: boolean;
  pools?: Array<{ ref?: string }>;
}

// --- Pool ---
export interface PoolMember {
  ip: { addr: string };
  port: number;
  down_reason?: string[];
}

export interface Pool extends AvResource {
  cloud_config_cnf?: { cloud_uuid?: string };
  vrf_context_ref?: string;
  members?: PoolMember[];
  port?: number;
  lb_algorithm?: string;
  enabled?: boolean;
  max_connections?: number;
  max_curl_connections?: number;
}

// --- HealthMonitor ---
export interface HealthMonitor extends AvResource {
  protocol?: string;
  type?: string;
  interval?: number;
  timeout?: number;
  threshold?: number;
  is_active?: boolean;
}

// --- PoolGroup ---
export interface PoolGroupMember {
  ref?: string;
}

export interface PoolGroup extends AvResource {
  pools?: PoolGroupMember[];
  selection_criteria?: string;
}

// --- VSVip ---
export interface VipEntry {
  ip: { addr: string };
  type?: string;
  enable_vip_compaction?: boolean;
}

export interface VSVip extends AvResource {
  vip?: VipEntry[];
  eip_profile_ref?: string;
}

// --- SSLCertificateAndKey ---
export interface SSLCertificateAndKey extends AvResource {
  certificate?: string;
  key?: string;
}
