import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const { deviceId } = await request.json()

    if (!deviceId) {
      return NextResponse.json(
        { error: "Device ID is required" },
        { status: 400 }
      )
    }

    const shrinkmeToken = process.env.SHRINKME_API_TOKEN

    // If no ShrinkMe token configured, skip the redirect
    if (!shrinkmeToken) {
      return NextResponse.json({ redirectUrl: null })
    }

    // Build callback URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const callbackUrl = `${baseUrl}?callback=success`

    // Create ShrinkMe shortened link
    try {
      const shrinkmeResponse = await fetch(
        `https://shrinkme.io/api?api=${shrinkmeToken}&url=${encodeURIComponent(callbackUrl)}`
      )
      const shrinkmeData = await shrinkmeResponse.json()

      if (shrinkmeData.status === "success" && shrinkmeData.shortenedUrl) {
        return NextResponse.json({ redirectUrl: shrinkmeData.shortenedUrl })
      }
    } catch (shrinkmeError) {
      console.error("ShrinkMe API error:", shrinkmeError)
    }

    // If ShrinkMe fails, return null to skip redirect
    return NextResponse.json({ redirectUrl: null })
  } catch (error) {
    console.error("Get redirect error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
