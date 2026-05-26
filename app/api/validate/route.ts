import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { isLicenseExpired } from "@/lib/license-utils"
import type { ValidateResponse } from "@/lib/types"

export async function POST(request: Request) {
  try {
    const { key, hwid } = await request.json()

    // Validate request body
    if (!key || !hwid) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, reason: "Key and HWID are required" },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Check if lua_validation is enabled
    const { data: luaSetting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "lua_validation")
      .single()

    if (!luaSetting?.enabled) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, reason: "License validation is currently disabled" },
        { status: 503 }
      )
    }

    // Find the license
    const { data: license, error: licenseError } = await supabase
      .from("licenses")
      .select("*")
      .eq("key", key)
      .single()

    if (licenseError || !license) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, reason: "License key not found" },
        { status: 404 }
      )
    }

    // Check if blocked
    if (license.is_blocked) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, reason: "License has been blocked" },
        { status: 403 }
      )
    }

    // Check if expired
    if (isLicenseExpired(license.expires_at)) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, reason: "License has expired" },
        { status: 403 }
      )
    }

    // Check HWID locking setting
    const { data: hwidSetting } = await supabase
      .from("system_settings")
      .select("enabled")
      .eq("id", "hwid_locking")
      .single()

    if (hwidSetting?.enabled) {
      // If license already has HWID and it doesn't match
      if (license.hwid && license.hwid !== hwid) {
        return NextResponse.json<ValidateResponse>(
          { valid: false, reason: "License is bound to a different device" },
          { status: 403 }
        )
      }

      // First time activation - bind HWID
      if (!license.hwid) {
        const { error: updateError } = await supabase
          .from("licenses")
          .update({ 
            hwid,
            last_verified_at: new Date().toISOString()
          })
          .eq("id", license.id)

        if (updateError) {
          console.error("Error binding HWID:", updateError)
          return NextResponse.json<ValidateResponse>(
            { valid: false, reason: "Failed to bind device" },
            { status: 500 }
          )
        }
      } else {
        // Update last_verified_at for existing activation
        await supabase
          .from("licenses")
          .update({ last_verified_at: new Date().toISOString() })
          .eq("id", license.id)
      }
    } else {
      // Just update last_verified_at if HWID locking is disabled
      await supabase
        .from("licenses")
        .update({ last_verified_at: new Date().toISOString() })
        .eq("id", license.id)
    }

    // License is valid
    return NextResponse.json<ValidateResponse>({
      valid: true,
      reason: "License is valid",
      type: license.type,
      expires_at: license.expires_at,
    })
  } catch (error) {
    console.error("Validate error:", error)
    return NextResponse.json<ValidateResponse>(
      { valid: false, reason: "Internal server error" },
      { status: 500 }
    )
  }
}
