import { AdminSidebar } from "@/components/admin-sidebar"
import { Toaster } from "@/components/ui/sonner"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <AdminSidebar>{children}</AdminSidebar>
      <Toaster position="top-right" />
    </>
  )
}
