import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { generateLicenseKey, calculateExpiryDate } from "@/lib/license-utils"

export async function POST(request: Request) {
  try {
    const { duration, deviceLimit } = await request.json()

    if (!duration || !deviceLimit) {
      return NextResponse.json(
        { error: "Duration and device limit are required" },
        { status: 400 }
      )
    }

    // Check if premium_key_gen is enabled
    const supabase = createAdminClient()
    
    const { data: setting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "premium_key_gen")
      .single()

    if (!setting?.enabled) {
      return NextResponse.json(
        { error: "Premium key generation is disabled" },
        { status: 403 }
      )
    }

    // Generate unique key
    let key: string
    let isUnique = false
    let attempts = 0
    const maxAttempts = 10

    do {
      key = generateLicenseKey("premium")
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

    const expiresAt = calculateExpiryDate(duration === "lifetime" ? "lifetime" : parseInt(duration))

    const { data: license, error } = await supabase
      .from("licenses")
      .insert({
        key: key!,
        type: "premium",
        device_limit: parseInt(deviceLimit),
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating license:", error)
      return NextResponse.json(
        { error: "Failed to create license" },
        { status: 500 }
      )
    }

    return NextResponse.json({ license })
  } catch (error) {
    console.error("Generate error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
