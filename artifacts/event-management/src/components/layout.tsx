import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useGetDashboardStats, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { LayoutDashboard, AlertTriangle, CalendarPlus, Activity, Menu } from "lucide-react";
import { Sidebar, SidebarHeader, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger, SidebarRail } from "@/components/ui/sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: stats } = useGetDashboardStats({ query: { refetchInterval: 30000, queryKey: getGetDashboardStatsQueryKey() } });

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden bg-background">
        <Sidebar className="border-r border-border/50">
          <SidebarHeader className="border-b border-border/50 p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-primary" />
              <div className="flex flex-col">
                <span className="font-bold tracking-tight text-sm">BTP COMMAND</span>
                <span className="text-[10px] text-muted-foreground font-mono">CMS-OPS-01</span>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location === "/"}>
                      <Link href="/">
                        <LayoutDashboard className="h-4 w-4" />
                        <span>Dashboard</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location === "/report"}>
                      <Link href="/report">
                        <AlertTriangle className="h-4 w-4" />
                        <span>Report Incident</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location === "/plan"}>
                      <Link href="/plan">
                        <CalendarPlus className="h-4 w-4" />
                        <span>Plan Event</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location.startsWith("/incidents")}>
                      <Link href="/incidents">
                        <Activity className="h-4 w-4" />
                        <span>Incident History</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between px-4 border-b border-border/50 bg-card/30 backdrop-blur-sm z-10">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <div className="h-4 w-px bg-border mx-2" />
              <span className="text-sm font-medium tracking-wide">
                {location === "/" ? "SYSTEM OVERVIEW" : 
                 location === "/report" ? "REPORT UNPLANNED INCIDENT" :
                 location === "/plan" ? "REGISTER PLANNED EVENT" :
                 "INCIDENT DATABASE"}
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-card border border-border/50 px-3 py-1.5 rounded-md">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-mono text-muted-foreground">ACTIVE EVENTS:</span>
                <span className="text-sm font-bold font-mono">{stats?.active_incidents || 0}</span>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto bg-background p-6">
            <div className="max-w-[1600px] mx-auto h-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
