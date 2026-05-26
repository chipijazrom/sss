import { SignJWT, jwtVerify } from "jose"
import { cookies } from "next/headers"

const ADMIN_SESSION_COOKIE = "admin_session"
const JWT_SECRET = new TextEncoder().encode(
  process.env.ADMIN_SECRET_KEY || "fallback-secret-key"
)

export async function createAdminSession(): Promise<string> {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET)

  return token
}

export async function verifyAdminSession(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, JWT_SECRET)
    return true
  } catch {
    return false
  }
}

export async function getAdminSession(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(ADMIN_SESSION_COOKIE)?.value || null
}

export async function setAdminSession(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 24 hours
    path: "/",
  })
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_SESSION_COOKIE)
}

export function validateAdminCredentials(
  username: string,
  password: string
): boolean {
  const adminUsername = process.env.ADMIN_USERNAME
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminUsername || !adminPassword) {
    console.error("Admin credentials not configured")
    return false
  }

  return username === adminUsername && password === adminPassword
}

export function validateAdminSecretHeader(secretKey: string | null): boolean {
  const adminSecretKey = process.env.ADMIN_SECRET_KEY

  if (!adminSecretKey) {
    console.error("Admin secret key not configured")
    return false
  }

  return secretKey === adminSecretKey
}
