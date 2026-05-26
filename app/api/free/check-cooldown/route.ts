import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { headers } from "next/headers"

export async function POST(request: Request) {
  try {
    const { deviceId } = await request.json()
    const headersList = await headers()
    const ip = headersList.get("x-forwarded-for")?.split(",")[0] || "unknown"

    if (!deviceId) {
      return NextResponse.json(
        { error: "Device ID is required" },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Check if cooldown system is enabled
    const { data: cooldownSetting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "cooldown_system")
      .single()

    if (!cooldownSetting?.enabled) {
      return NextResponse.json({ ok: true })
    }

    // Check for active cooldown
    const now = new Date().toISOString()
    const { data: cooldown } = await supabase
      .from("cooldown_tracker")
      .select("banned_until")
      .or(`ip.eq.${ip},device_id.eq.${deviceId}`)
      .gt("banned_until", now)
      .order("banned_until", { ascending: false })
      .limit(1)
      .single()

    if (cooldown) {
      return NextResponse.json(
        { 
          error: "You are on cooldown. Please wait before claiming another key.",
          cooldownEnd: cooldown.banned_until
        },
        { status: 429 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Check cooldown error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
