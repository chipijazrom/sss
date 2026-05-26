export interface License {
  id: string
  key: string
  type: "premium" | "free"
  device_limit: number
  hwid: string | null
  created_at: string
  expires_at: string
  is_blocked: boolean
  last_verified_at: string | null
}

export interface SystemSetting {
  id: string
  enabled: boolean
  updated_at: string
}

export interface CooldownTracker {
  id: string
  ip: string
  device_id: string
  banned_until: string
  created_at: string
}

export interface DashboardStats {
  total_keys: number
  active_premium: number
  active_free: number
  blocked_keys: number
}

export interface KeysPerDay {
  date: string
  premium: number
  free: number
}

export type SystemSettingId = 
  | "free_key_gen" 
  | "premium_key_gen" 
  | "lua_validation" 
  | "hwid_locking" 
  | "cooldown_system"

export interface ValidateRequest {
  key: string
  hwid: string
}

export interface ValidateResponse {
  valid: boolean
  reason: string
  type?: "premium" | "free"
  expires_at?: string
}
