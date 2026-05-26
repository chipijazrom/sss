"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Rocket, Key, Clock, Shield, Copy, Loader2, ExternalLink, Lock } from "lucide-react"
import Link from "next/link"
import { Toaster } from "@/components/ui/sonner"

type ClaimState = "idle" | "redirect" | "claiming" | "success" | "cooldown"

export default function HomePage() {
  const [state, setState] = useState<ClaimState>("idle")
  const [licenseKey, setLicenseKey] = useState("")
  const [cooldownEnd, setCooldownEnd] = useState<Date | null>(null)
  const [timeRemaining, setTimeRemaining] = useState("")
  const [deviceId, setDeviceId] = useState("")

  useEffect(() => {
    // Generate or retrieve device ID
    let storedDeviceId = localStorage.getItem("deviceId")
    if (!storedDeviceId) {
      storedDeviceId = generateDeviceId()
      localStorage.setItem("deviceId", storedDeviceId)
    }
    setDeviceId(storedDeviceId)

    // Check URL for callback parameters
    const params = new URLSearchParams(window.location.search)
    const callback = params.get("callback")
    if (callback === "success") {
      handleClaimKey()
      // Clean up URL
      window.history.replaceState({}, "", "/")
    }
  }, [])

  useEffect(() => {
    if (!cooldownEnd) return

    const interval = setInterval(() => {
      const now = new Date()
      const diff = cooldownEnd.getTime() - now.getTime()
      
      if (diff <= 0) {
        setCooldownEnd(null)
        setState("idle")
        setTimeRemaining("")
      } else {
        const minutes = Math.floor(diff / 60000)
        const seconds = Math.floor((diff % 60000) / 1000)
        setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, "0")}`)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [cooldownEnd])

  const generateDeviceId = () => {
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("")
  }

  const handleGetKey = async () => {
    setState("redirect")
    
    try {
      // First check if user is on cooldown
      const checkResponse = await fetch("/api/free/check-cooldown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      })
      const checkData = await checkResponse.json()

      if (!checkResponse.ok) {
        if (checkData.cooldownEnd) {
          setCooldownEnd(new Date(checkData.cooldownEnd))
          setState("cooldown")
          toast.error(checkData.error)
          return
        }
        toast.error(checkData.error || "Failed to check cooldown")
        setState("idle")
        return
      }

      // Get the ShrinkMe redirect URL
      const redirectResponse = await fetch("/api/free/get-redirect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      })
      const redirectData = await redirectResponse.json()

      if (!redirectResponse.ok) {
        toast.error(redirectData.error || "Failed to get redirect URL")
        setState("idle")
        return
      }

      // Redirect to ShrinkMe
      if (redirectData.redirectUrl) {
        window.location.href = redirectData.redirectUrl
      } else {
        // If no ShrinkMe token configured, skip to claim directly
        await handleClaimKey()
      }
    } catch {
      toast.error("An error occurred. Please try again.")
      setState("idle")
    }
  }

  const handleClaimKey = async () => {
    setState("claiming")
    
    try {
      const response = await fetch("/api/free/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      })
      const data = await response.json()

      if (response.ok) {
        setLicenseKey(data.key)
        setState("success")
        toast.success("Free license key generated!")
      } else {
        if (data.cooldownEnd) {
          setCooldownEnd(new Date(data.cooldownEnd))
          setState("cooldown")
        } else {
          setState("idle")
        }
        toast.error(data.error || "Failed to generate key")
      }
    } catch {
      toast.error("An error occurred. Please try again.")
      setState("idle")
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(licenseKey)
    toast.success("Copied to clipboard!")
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Rocket className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">SPACE MLBB</span>
          </div>
          <Link href="/admin/login">
            <Button variant="outline" size="sm">
              <Lock className="mr-2 h-4 w-4" />
              Admin Login
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Get Your Free License Key
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Unlock MLBB features with a free 1-day license key. 
            Complete a quick verification to claim yours.
          </p>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <Key className="h-5 w-5" />
                Free 1-Day License
              </CardTitle>
              <CardDescription>
                Valid for 24 hours with single device activation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {state === "idle" && (
                <Button size="lg" className="w-full" onClick={handleGetKey}>
                  Get Free Key
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              )}

              {state === "redirect" && (
                <div className="flex flex-col items-center gap-2 py-4">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p className="text-muted-foreground">Preparing verification...</p>
                </div>
              )}

              {state === "claiming" && (
                <div className="flex flex-col items-center gap-2 py-4">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p className="text-muted-foreground">Generating your key...</p>
                </div>
              )}

              {state === "cooldown" && (
                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                  <div className="flex items-center gap-2 text-amber-500">
                    <Clock className="h-5 w-5" />
                    <span className="font-medium">Cooldown Active</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Please wait before claiming another key
                  </p>
                  <div className="mt-3 text-2xl font-bold tabular-nums">
                    {timeRemaining}
                  </div>
                </div>
              )}

              {state === "success" && (
                <div className="space-y-4">
                  <div className="rounded-lg border bg-muted p-4">
                    <Label className="text-xs text-muted-foreground">Your License Key</Label>
                    <div className="mt-1 flex items-center gap-2">
                      <Input
                        value={licenseKey}
                        readOnly
                        className="font-mono text-center"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={copyToClipboard}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    This key will expire in 24 hours. Copy it now and use it in your game client.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Features */}
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            <div className="rounded-lg border p-6 text-left">
              <Clock className="h-8 w-8 text-primary" />
              <h3 className="mt-4 font-semibold">24-Hour Access</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Full access to all features for 24 hours
              </p>
            </div>
            <div className="rounded-lg border p-6 text-left">
              <Shield className="h-8 w-8 text-primary" />
              <h3 className="mt-4 font-semibold">Secure Activation</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                HWID-locked for your device only
              </p>
            </div>
            <div className="rounded-lg border p-6 text-left">
              <Key className="h-8 w-8 text-primary" />
              <h3 className="mt-4 font-semibold">Instant Generation</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Get your key immediately after verification
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <p>SPACE MLBB License Management System</p>
        </div>
      </footer>
    </div>
  )
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={className}>{children}</label>
}
