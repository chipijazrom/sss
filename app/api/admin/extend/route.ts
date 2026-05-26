import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const { id, days } = await request.json()

    if (!id || !days) {
      return NextResponse.json(
        { error: "License ID and days are required" },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Get current license
    const { data: license, error: fetchError } = await supabase
      .from("licenses")
      .select("expires_at")
      .eq("id", id)
      .single()

    if (fetchError || !license) {
      return NextResponse.json(
        { error: "License not found" },
        { status: 404 }
      )
    }

    // Calculate new expiry date
    const currentExpiry = new Date(license.expires_at)
    const now = new Date()
    const baseDate = currentExpiry > now ? currentExpiry : now
    baseDate.setDate(baseDate.getDate() + parseInt(days))

    const { data: updatedLicense, error: updateError } = await supabase
      .from("licenses")
      .update({ expires_at: baseDate.toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (updateError) {
      console.error("Error extending license:", updateError)
      return NextResponse.json(
        { error: "Failed to extend license" },
        { status: 500 }
      )
    }

    return NextResponse.json({ license: updatedLicense })
  } catch (error) {
    console.error("Extend error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
