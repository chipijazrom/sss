export function generateLicenseKey(type: "premium" | "free"): string {
  const prefix = type === "premium" ? "MLBB-PREMIUM" : "MLBB-FREE"
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let suffix = ""
  
  for (let i = 0; i < 5; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  
  return `${prefix}-${suffix}`
}

export function calculateExpiryDate(days: number | "lifetime"): Date {
  if (days === "lifetime") {
    // Set to 100 years in the future for "lifetime"
    const date = new Date()
    date.setFullYear(date.getFullYear() + 100)
    return date
  }
  
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}

export function isLicenseExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date()
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function isLifetimeLicense(expiresAt: string): boolean {
  const expiryDate = new Date(expiresAt)
  const now = new Date()
  const yearsUntilExpiry = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 365)
  return yearsUntilExpiry > 50
}

export function getLicenseStatus(license: {
  is_blocked: boolean
  expires_at: string
}): "active" | "expired" | "blocked" {
  if (license.is_blocked) return "blocked"
  if (isLicenseExpired(license.expires_at)) return "expired"
  return "active"
}
