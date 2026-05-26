"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { 
  Plus, 
  Search, 
  Trash2, 
  Clock, 
  Ban, 
  Loader2,
  Copy,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import type { License } from "@/lib/types"
import { formatDate, getLicenseStatus, isLifetimeLicense } from "@/lib/license-utils"

export default function KeyManagerPage() {
  const [licenses, setLicenses] = useState<License[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  
  // Generate dialog state
  const [isGenerateOpen, setIsGenerateOpen] = useState(false)
  const [duration, setDuration] = useState("7")
  const [deviceLimit, setDeviceLimit] = useState("1")
  const [isGenerating, setIsGenerating] = useState(false)
  
  // Extend dialog state
  const [extendLicense, setExtendLicense] = useState<License | null>(null)
  const [extendDays, setExtendDays] = useState("7")
  const [isExtending, setIsExtending] = useState(false)
  
  // Delete dialog state
  const [deleteLicense, setDeleteLicense] = useState<License | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchLicenses = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        search,
      })
      const response = await fetch(`/api/admin/licenses?${params}`, {
        credentials: "include",
      })
      const data = await response.json()
      
      if (response.ok) {
        setLicenses(data.licenses || [])
        setTotalPages(data.totalPages || 1)
      } else {
        toast.error(data.error || "Failed to fetch licenses")
      }
    } catch {
      toast.error("Failed to fetch licenses")
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    fetchLicenses()
  }, [fetchLicenses])

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch("/api/admin/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ duration, deviceLimit }),
      })
      const data = await response.json()
      
      if (response.ok) {
        toast.success("License key generated successfully")
        setIsGenerateOpen(false)
        fetchLicenses()
      } else {
        toast.error(data.error || "Failed to generate license")
      }
    } catch {
      toast.error("Failed to generate license")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExtend = async () => {
    if (!extendLicense) return
    setIsExtending(true)
    try {
      const response = await fetch("/api/admin/extend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ id: extendLicense.id, days: extendDays }),
      })
      const data = await response.json()
      
      if (response.ok) {
        toast.success("License extended successfully")
        setExtendLicense(null)
        fetchLicenses()
      } else {
        toast.error(data.error || "Failed to extend license")
      }
    } catch {
      toast.error("Failed to extend license")
    } finally {
      setIsExtending(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteLicense) return
    setIsDeleting(true)
    try {
      const response = await fetch("/api/admin/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ id: deleteLicense.id }),
      })
      const data = await response.json()
      
      if (response.ok) {
        toast.success("License deleted successfully")
        setDeleteLicense(null)
        fetchLicenses()
      } else {
        toast.error(data.error || "Failed to delete license")
      }
    } catch {
      toast.error("Failed to delete license")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleToggleBlock = async (license: License) => {
    try {
      const response = await fetch("/api/admin/toggle-block", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ id: license.id }),
      })
      const data = await response.json()
      
      if (response.ok) {
        toast.success(
          data.license.is_blocked 
            ? "License blocked successfully" 
            : "License unblocked successfully"
        )
        fetchLicenses()
      } else {
        toast.error(data.error || "Failed to toggle block")
      }
    } catch {
      toast.error("Failed to toggle block")
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  const getStatusBadge = (license: License) => {
    const status = getLicenseStatus(license)
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      active: "default",
      expired: "secondary",
      blocked: "destructive",
    }
    return (
      <Badge variant={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Key Manager</h1>
          <p className="text-muted-foreground">
            Manage premium license keys
          </p>
        </div>
        <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Generate Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Premium Key</DialogTitle>
              <DialogDescription>
                Create a new premium license key with custom settings
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Duration</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">7 Days</SelectItem>
                    <SelectItem value="30">30 Days</SelectItem>
                    <SelectItem value="lifetime">Lifetime</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Device Limit</Label>
                <Input
                  type="number"
                  min="1"
                  max="999"
                  value={deviceLimit}
                  onChange={(e) => setDeviceLimit(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsGenerateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Generate"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Premium Keys</CardTitle>
          <CardDescription>
            View and manage all premium license keys
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by key..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-10"
              />
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>License Key</TableHead>
                  <TableHead>Max Devices</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </TableCell>
                  </TableRow>
                ) : licenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No licenses found
                    </TableCell>
                  </TableRow>
                ) : (
                  licenses.map((license) => (
                    <TableRow key={license.id}>
                      <TableCell className="font-mono text-sm">
                        <div className="flex items-center gap-2">
                          <span>{license.key}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => copyToClipboard(license.key)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>{license.device_limit}</TableCell>
                      <TableCell>{formatDate(license.created_at)}</TableCell>
                      <TableCell>
                        {isLifetimeLicense(license.expires_at) 
                          ? "Lifetime" 
                          : formatDate(license.expires_at)}
                      </TableCell>
                      <TableCell>{getStatusBadge(license)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setExtendLicense(license)}
                            title="Extend"
                          >
                            <Clock className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleBlock(license)}
                            title={license.is_blocked ? "Unblock" : "Block"}
                          >
                            <Ban className={`h-4 w-4 ${license.is_blocked ? "text-destructive" : ""}`} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteLicense(license)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extend Dialog */}
      <Dialog open={!!extendLicense} onOpenChange={() => setExtendLicense(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Extend License</DialogTitle>
            <DialogDescription>
              Add days to the license expiration
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>License Key</Label>
              <Input value={extendLicense?.key || ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>Days to Add</Label>
              <Input
                type="number"
                min="1"
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtendLicense(null)}>
              Cancel
            </Button>
            <Button onClick={handleExtend} disabled={isExtending}>
              {isExtending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Extending...
                </>
              ) : (
                "Extend"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={!!deleteLicense} onOpenChange={() => setDeleteLicense(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete License</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this license? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="rounded-md bg-muted p-3 font-mono text-sm">
              {deleteLicense?.key}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteLicense(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
