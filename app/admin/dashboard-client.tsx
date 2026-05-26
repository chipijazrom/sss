"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Key, ShieldCheck, Gift, Ban } from "lucide-react"
import type { DashboardStats, KeysPerDay } from "@/lib/types"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"

interface DashboardClientProps {
  stats: DashboardStats
  keysPerDay: KeysPerDay[]
}

const chartConfig = {
  premium: {
    label: "Premium",
    color: "var(--chart-1)",
  },
  free: {
    label: "Free",
    color: "var(--chart-2)",
  },
}

export function DashboardClient({ stats, keysPerDay }: DashboardClientProps) {
  const statCards = [
    {
      title: "Total Keys",
      value: stats.total_keys,
      icon: Key,
      description: "All generated license keys",
    },
    {
      title: "Active Premium",
      value: stats.active_premium,
      icon: ShieldCheck,
      description: "Valid premium licenses",
    },
    {
      title: "Active Free",
      value: stats.active_free,
      icon: Gift,
      description: "Valid free licenses",
    },
    {
      title: "Blocked Keys",
      value: stats.blocked_keys,
      icon: Ban,
      description: "HWID blocked licenses",
    },
  ]

  const formattedChartData = keysPerDay.map((item) => ({
    ...item,
    date: new Date(item.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your license management system
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Keys Created (Last 7 Days)</CardTitle>
          <CardDescription>
            Daily breakdown of premium and free license key generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formattedChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  className="text-xs"
                  tick={{ fill: "var(--foreground)" }}
                />
                <YAxis
                  className="text-xs"
                  tick={{ fill: "var(--foreground)" }}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar
                  dataKey="premium"
                  name="Premium"
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="free"
                  name="Free"
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
