import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = createAdminClient()

    const { data: settings, error } = await supabase
      .from("system_settings")
      .select("*")
      .order("id")

    if (error) {
      console.error("Error fetching settings:", error)
      return NextResponse.json(
        { error: "Failed to fetch settings" },
        { status: 500 }
      )
    }

    return NextResponse.json({ settings })
  } catch (error) {
    console.error("Settings fetch error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const { id, enabled, password } = await request.json()

    if (!id || typeof enabled !== "boolean") {
      return NextResponse.json(
        { error: "Setting ID and enabled status are required" },
        { status: 400 }
      )
    }

    // For critical features, require password confirmation
    const criticalSettings = ["lua_validation", "hwid_locking", "premium_key_gen"]
    if (criticalSettings.includes(id) && !enabled) {
      if (!password || password !== process.env.ADMIN_PASSWORD) {
        return NextResponse.json(
          { error: "Invalid admin password" },
          { status: 401 }
        )
      }
    }

    const supabase = createAdminClient()

    const { data: setting, error } = await supabase
      .from("system_settings")
      .update({ enabled, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating setting:", error)
      return NextResponse.json(
        { error: "Failed to update setting" },
        { status: 500 }
      )
    }

    return NextResponse.json({ setting })
  } catch (error) {
    console.error("Settings update error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
