import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtVerify } from "jose"

const ADMIN_SESSION_COOKIE = "admin_session"

async function verifyToken(token: string): Promise<boolean> {
  try {
    const secret = new TextEncoder().encode(
      process.env.ADMIN_SECRET_KEY || "fallback-secret-key"
    )
    await jwtVerify(token, secret)
    return true
  } catch {
    return false
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protect admin routes (except login)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const sessionToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value

    if (!sessionToken) {
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }

    const isValid = await verifyToken(sessionToken)
    if (!isValid) {
      const response = NextResponse.redirect(new URL("/admin/login", request.url))
      response.cookies.delete(ADMIN_SESSION_COOKIE)
      return response
    }
  }

  // Protect admin API routes
  if (pathname.startsWith("/api/admin")) {
    // Allow access via X-Admin-Secret header (for external/programmatic access)
    const secretKey = request.headers.get("X-Admin-Secret")
    const adminSecretKey = process.env.ADMIN_SECRET_KEY

    if (adminSecretKey && secretKey === adminSecretKey) {
      return NextResponse.next()
    }

    // Or allow access via valid session cookie (for admin panel UI)
    const sessionToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value
    if (sessionToken) {
      const isValid = await verifyToken(sessionToken)
      if (isValid) {
        return NextResponse.next()
      }
    }

    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    )
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
}
