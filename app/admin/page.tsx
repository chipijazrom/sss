import { createAdminClient } from "@/lib/supabase/server"
import { DashboardClient } from "./dashboard-client"
import type { DashboardStats, KeysPerDay } from "@/lib/types"

async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = createAdminClient()
  const now = new Date().toISOString()

  const [totalResult, premiumResult, freeResult, blockedResult] = await Promise.all([
    supabase.from("licenses").select("*", { count: "exact", head: true }),
    supabase
      .from("licenses")
      .select("*", { count: "exact", head: true })
      .eq("type", "premium")
      .eq("is_blocked", false)
      .gt("expires_at", now),
    supabase
      .from("licenses")
      .select("*", { count: "exact", head: true })
      .eq("type", "free")
      .eq("is_blocked", false)
      .gt("expires_at", now),
    supabase
      .from("licenses")
      .select("*", { count: "exact", head: true })
      .eq("is_blocked", true),
  ])

  return {
    total_keys: totalResult.count || 0,
    active_premium: premiumResult.count || 0,
    active_free: freeResult.count || 0,
    blocked_keys: blockedResult.count || 0,
  }
}

async function getKeysPerDay(): Promise<KeysPerDay[]> {
  const supabase = createAdminClient()

  // Get data for the last 7 days
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  sevenDaysAgo.setHours(0, 0, 0, 0)

  const { data: licenses } = await supabase
    .from("licenses")
    .select("created_at, type")
    .gte("created_at", sevenDaysAgo.toISOString())
    .order("created_at", { ascending: true })

  // Group by date
  const grouped: Record<string, { premium: number; free: number }> = {}

  // Initialize all 7 days
  for (let i = 0; i < 7; i++) {
    const date = new Date(sevenDaysAgo)
    date.setDate(date.getDate() + i)
    const dateStr = date.toISOString().split("T")[0]
    grouped[dateStr] = { premium: 0, free: 0 }
  }

  // Count licenses per day
  licenses?.forEach((license) => {
    const dateStr = new Date(license.created_at).toISOString().split("T")[0]
    if (grouped[dateStr]) {
      if (license.type === "premium") {
        grouped[dateStr].premium++
      } else {
        grouped[dateStr].free++
      }
    }
  })

  return Object.entries(grouped).map(([date, counts]) => ({
    date,
    ...counts,
  }))
}

export default async function AdminDashboardPage() {
  const [stats, keysPerDay] = await Promise.all([
    getDashboardStats(),
    getKeysPerDay(),
  ])

  return <DashboardClient stats={stats} keysPerDay={keysPerDay} />
}
