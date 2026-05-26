"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { Loader2, AlertTriangle, Key, Shield, Clock, Lock, Gift } from "lucide-react"
import type { SystemSetting, SystemSettingId } from "@/lib/types"

interface SettingConfig {
  id: SystemSettingId
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  critical: boolean
}

const settingsConfig: SettingConfig[] = [
  {
    id: "free_key_gen",
    title: "Free Key Generation",
    description: "Allow users to generate free 1-day license keys",
    icon: Gift,
    critical: false,
  },
  {
    id: "premium_key_gen",
    title: "Premium Key Generation",
    description: "Allow admin to generate premium license keys",
    icon: Key,
    critical: true,
  },
  {
    id: "lua_validation",
    title: "Lua Validation",
    description: "Enable license validation from Lua game clients",
    icon: Shield,
    critical: true,
  },
  {
    id: "hwid_locking",
    title: "HWID Locking",
    description: "Lock licenses to specific hardware IDs after first activation",
    icon: Lock,
    critical: true,
  },
  {
    id: "cooldown_system",
    title: "Cooldown System",
    description: "Enable anti-spam cooldown for free key generation",
    icon: Clock,
    critical: false,
  },
]

export default function SystemControlsPage() {
  const [settings, setSettings] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  
  // Password confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    settingId: string
    newValue: boolean
  } | null>(null)
  const [password, setPassword] = useState("")
  const [passwordError, setPasswordError] = useState("")

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/admin/settings", {
        credentials: "include",
      })
      const data = await response.json()
      
      if (response.ok) {
        const settingsMap: Record<string, boolean> = {}
        data.settings?.forEach((s: SystemSetting) => {
          settingsMap[s.id] = s.enabled
        })
        setSettings(settingsMap)
      } else {
        toast.error(data.error || "Failed to fetch settings")
      }
    } catch {
      toast.error("Failed to fetch settings")
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = async (settingId: string, newValue: boolean) => {
    const config = settingsConfig.find((s) => s.id === settingId)
    
    // If disabling a critical setting, require password confirmation
    if (config?.critical && !newValue) {
      setConfirmDialog({ settingId, newValue })
      setPassword("")
      setPasswordError("")
      return
    }

    await updateSetting(settingId, newValue)
  }

  const updateSetting = async (settingId: string, newValue: boolean, confirmPassword?: string) => {
    setUpdating(settingId)
    try {
      const body: Record<string, unknown> = { id: settingId, enabled: newValue }
      if (confirmPassword) {
        body.password = confirmPassword
      }

      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await response.json()
      
      if (response.ok) {
        setSettings((prev) => ({ ...prev, [settingId]: newValue }))
        toast.success(`Setting ${newValue ? "enabled" : "disabled"} successfully`)
        setConfirmDialog(null)
      } else {
        if (response.status === 401) {
          setPasswordError("Invalid admin password")
        } else {
          toast.error(data.error || "Failed to update setting")
        }
      }
    } catch {
      toast.error("Failed to update setting")
    } finally {
      setUpdating(null)
    }
  }

  const handleConfirmDisable = () => {
    if (!confirmDialog || !password) {
      setPasswordError("Password is required")
      return
    }
    updateSetting(confirmDialog.settingId, confirmDialog.newValue, password)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Controls</h1>
        <p className="text-muted-foreground">
          Manage system-wide settings and feature toggles
        </p>
      </div>

      <div className="grid gap-4">
        {settingsConfig.map((config) => (
          <Card key={config.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <config.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {config.title}
                      {config.critical && (
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                      )}
                    </CardTitle>
                    <CardDescription>{config.description}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {updating === config.id && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <Switch
                    checked={settings[config.id] ?? true}
                    onCheckedChange={(checked) => handleToggle(config.id, checked)}
                    disabled={updating === config.id}
                  />
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card className="border-amber-500/50 bg-amber-500/5">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-500">Critical Settings</p>
              <p className="text-sm text-muted-foreground mt-1">
                Settings marked with a warning icon are critical and require admin password 
                confirmation before disabling. This helps prevent accidental disruption to 
                your license validation system.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Password Confirmation Dialog */}
      <Dialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Confirm Critical Change
            </DialogTitle>
            <DialogDescription>
              You are about to disable a critical system setting. Please enter your admin 
              password to confirm this action.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Admin Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setPasswordError("")
                }}
                placeholder="Enter your admin password"
              />
              {passwordError && (
                <p className="text-sm text-destructive">{passwordError}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog(null)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmDisable}
              disabled={!password || updating !== null}
            >
              {updating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                "Confirm Disable"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
