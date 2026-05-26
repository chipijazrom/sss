import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const { id } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: "License ID is required" },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Get current license
    const { data: license, error: fetchError } = await supabase
      .from("licenses")
      .select("is_blocked")
      .eq("id", id)
      .single()

    if (fetchError || !license) {
      return NextResponse.json(
        { error: "License not found" },
        { status: 404 }
      )
    }

    // Toggle blocked status
    const { data: updatedLicense, error: updateError } = await supabase
      .from("licenses")
      .update({ is_blocked: !license.is_blocked })
      .eq("id", id)
      .select()
      .single()

    if (updateError) {
      console.error("Error toggling block:", updateError)
      return NextResponse.json(
        { error: "Failed to toggle block status" },
        { status: 500 }
      )
    }

    return NextResponse.json({ license: updatedLicense })
  } catch (error) {
    console.error("Toggle block error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
