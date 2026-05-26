import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")
    const offset = (page - 1) * limit

    const supabase = createAdminClient()

    let query = supabase
      .from("licenses")
      .select("*", { count: "exact" })
      .eq("type", "premium")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (search) {
      query = query.ilike("key", `%${search}%`)
    }

    const { data: licenses, count, error } = await query

    if (error) {
      console.error("Error fetching licenses:", error)
      return NextResponse.json(
        { error: "Failed to fetch licenses" },
        { status: 500 }
      )
    }

    return NextResponse.json({
      licenses,
      total: count || 0,
      page,
      totalPages: Math.ceil((count || 0) / limit),
    })
  } catch (error) {
    console.error("Licenses fetch error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
