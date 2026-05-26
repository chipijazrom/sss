import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { generateLicenseKey, calculateExpiryDate } from "@/lib/license-utils"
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

    // Check if free key generation is enabled
    const { data: freeKeySetting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "free_key_gen")
      .single()

    if (!freeKeySetting?.enabled) {
      return NextResponse.json(
        { error: "Free key generation is currently disabled" },
        { status: 403 }
      )
    }

    // Check cooldown system
    const { data: cooldownSetting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "cooldown_system")
      .single()

    if (cooldownSetting?.enabled) {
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
    }

    // Generate unique free key
    let key: string
    let isUnique = false
    let attempts = 0
    const maxAttempts = 10

    do {
      key = generateLicenseKey("free")
      const { data: existing } = await supabase
        .from("licenses")
        .select("id")
        .eq("key", key)
        .single()

      if (!existing) {
        isUnique = true
      }
      attempts++
    } while (!isUnique && attempts < maxAttempts)

    if (!isUnique) {
      return NextResponse.json(
        { error: "Failed to generate unique key" },
        { status: 500 }
      )
    }

    // Create the free license (expires in 1 day, device limit = 1)
    const expiresAt = calculateExpiryDate(1)

    const { data: license, error: insertError } = await supabase
      .from("licenses")
      .insert({
        key: key!,
        type: "free",
        device_limit: 1,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      console.error("Error creating free license:", insertError)
      return NextResponse.json(
        { error: "Failed to create license" },
        { status: 500 }
      )
    }

    // Add cooldown entry if cooldown system is enabled
    if (cooldownSetting?.enabled) {
      const bannedUntil = new Date()
      bannedUntil.setMinutes(bannedUntil.getMinutes() + 30) // 30 minute cooldown

      await supabase.from("cooldown_tracker").insert({
        ip,
        device_id: deviceId,
        banned_until: bannedUntil.toISOString(),
      })
    }

    return NextResponse.json({ key: license.key })
  } catch (error) {
    console.error("Claim error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
