import {
  useGetDashboardStats,
  useListIncidents,
  getListIncidentsQueryKey,
  getGetDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertTriangle, CalendarCheck, CheckCircle2, ShieldAlert,
  Activity, MapPin, Clock, TrendingUp,
} from "lucide-react";
import type { Incident } from "@workspace/api-client-react";
import React from "react";

const SEV_COLORS = { High: "#ef4444", Medium: "#f59e0b", Low: "#10b981" } as const;

/* ──────────────────────────── helpers ──────────────────────────── */

function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    severity === "High"
      ? "bg-red-500/20 text-red-400 border-red-500/40"
      : severity === "Medium"
      ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
      : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls}`}>
      {severity}
    </span>
  );
}

function StatCard({
  label, value, icon: Icon, color, sub,
}: {
  label: string; value: number | string; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <Card className="relative overflow-hidden border-border/50 bg-card/60 backdrop-blur-sm" data-testid={`stat-card-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold mt-1 tabular">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`p-2 rounded-lg ${color}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
      <div className={`absolute inset-x-0 bottom-0 h-0.5 ${color.replace("/10", "/60")}`} />
    </Card>
  );
}

/* ─────────────────── SVG Dot Map (Bengaluru) ─────────────────── */
// Bounding box: lat [12.85, 13.10] lon [77.45, 77.80]
const MAP_LAT_MIN = 12.85, MAP_LAT_MAX = 13.10;
const MAP_LON_MIN = 77.45, MAP_LON_MAX = 77.80;

function latLonToPercent(lat: number, lon: number): [number, number] {
  const x = ((lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN)) * 100;
  const y = ((MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN)) * 100;
  return [x, y];
}

const LANDMARKS = [
  { name: "CBD", lat: 12.977, lon: 77.595 },
  { name: "Whitefield", lat: 12.969, lon: 77.750 },
  { name: "Yelahanka", lat: 13.100, lon: 77.594 },
  { name: "Mysore Rd", lat: 12.936, lon: 77.518 },
  { name: "Silk Board", lat: 12.916, lon: 77.623 },
  { name: "Marathahalli", lat: 12.959, lon: 77.700 },
];

function IncidentDotMap({ incidents }: { incidents: Incident[] }) {
  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[hsl(222_47%_7%)] border border-border/30">
      {/* Grid lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        {[...Array(6)].map((_, i) => (
          <line key={`h${i}`} x1="0" y1={`${i * 20}%`} x2="100%" y2={`${i * 20}%`} stroke="#334155" strokeWidth="1" />
        ))}
        {[...Array(8)].map((_, i) => (
          <line key={`v${i}`} x1={`${i * 14.28}%`} y1="0" x2={`${i * 14.28}%`} y2="100%" stroke="#334155" strokeWidth="1" />
        ))}
      </svg>

      {/* Landmark labels */}
      {LANDMARKS.map((lm) => {
        const [x, y] = latLonToPercent(lm.lat, lm.lon);
        return (
          <div
            key={lm.name}
            style={{ left: `${x}%`, top: `${y}%` }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2"
          >
            <div className="w-1 h-1 rounded-full bg-slate-500" />
            <span className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] text-slate-500 whitespace-nowrap">{lm.name}</span>
          </div>
        );
      })}

      {/* Incident dots */}
      {incidents.map((inc) => {
        if (!inc.latitude || !inc.longitude) return null;
        const [x, y] = latLonToPercent(inc.latitude, inc.longitude);
        const color = SEV_COLORS[inc.prediction?.severity as keyof typeof SEV_COLORS] ?? "#3b82f6";
        const isActive = inc.status === "active";
        const causeLabel = inc.event_cause?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        return (
          <div
            key={inc.id}
            style={{ left: `${x}%`, top: `${y}%` }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 group cursor-pointer z-10"
            data-testid={`map-dot-${inc.id}`}
          >
            <div
              style={{ background: color, boxShadow: `0 0 ${isActive ? "8px" : "3px"} ${color}88` }}
              className={`w-3 h-3 rounded-full border-2 border-white/20 transition-transform group-hover:scale-150 ${isActive ? "animate-pulse" : "opacity-60"}`}
            />
            {/* Tooltip */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
              <div className="bg-card border border-border rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap shadow-xl">
                <div className="font-semibold">{causeLabel}</div>
                <div className="text-muted-foreground">{inc.location}</div>
                <div style={{ color }} className="font-medium">{inc.prediction?.severity} severity</div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Legend */}
      <div className="absolute bottom-2 right-2 flex items-center gap-2 bg-card/80 backdrop-blur-sm px-2 py-1.5 rounded border border-border/40">
        {Object.entries(SEV_COLORS).map(([sev, clr]) => (
          <span key={sev} className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <span style={{ background: clr }} className="w-2 h-2 rounded-full" />{sev}
          </span>
        ))}
      </div>

      {/* Center label */}
      {incidents.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
          No incidents to display
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── Dashboard ──────────────────────────── */

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { refetchInterval: 30000, queryKey: getGetDashboardStatsQueryKey() },
  });
  const { data: incidentData, isLoading: incLoading } = useListIncidents(
    { limit: 100 },
    { query: { refetchInterval: 30000, queryKey: getListIncidentsQueryKey({ limit: 100 }) } }
  );

  const incidents = incidentData?.incidents ?? [];
  const activeIncidents = incidents.filter((i) => i.status === "active").slice(0, 8);

  const severityData = stats
    ? [
        { name: "High", value: stats.severity_breakdown.high, fill: "#ef4444" },
        { name: "Medium", value: stats.severity_breakdown.medium, fill: "#f59e0b" },
        { name: "Low", value: stats.severity_breakdown.low, fill: "#10b981" },
      ].filter((d) => d.value > 0)
    : [];

  const corridorData = (stats?.top_corridors ?? []).map((c) => ({
    name: c.corridor.length > 18 ? c.corridor.slice(0, 16) + "…" : c.corridor,
    count: c.count,
  }));

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <StatCard
              label="Total Incidents"
              value={stats?.total_incidents ?? 0}
              icon={Activity}
              color="bg-blue-500/10 text-blue-400"
              sub={`${stats?.unplanned_count ?? 0} unplanned · ${stats?.planned_count ?? 0} planned`}
            />
            <StatCard
              label="Active Now"
              value={stats?.active_incidents ?? 0}
              icon={AlertTriangle}
              color="bg-amber-500/10 text-amber-400"
              sub="Requires attention"
            />
            <StatCard
              label="Resolved"
              value={stats?.resolved_incidents ?? 0}
              icon={CheckCircle2}
              color="bg-emerald-500/10 text-emerald-400"
              sub="Successfully closed"
            />
            <StatCard
              label="High Severity"
              value={stats?.high_severity ?? 0}
              icon={ShieldAlert}
              color="bg-red-500/10 text-red-400"
              sub={`Avg duration: ${stats?.avg_duration_minutes ?? 0} min`}
            />
          </>
        )}
      </div>

      {/* Map + Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Incident Dot Map */}
        <Card className="lg:col-span-2 border-border/50 bg-card/60" data-testid="map-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <MapPin className="h-4 w-4 text-primary" />
              INCIDENT MAP — BENGALURU
              <span className="ml-auto text-xs text-muted-foreground font-normal">
                {incidents.length} total · {incidents.filter(i => i.status === "active").length} active
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 h-72">
            {incLoading ? (
              <Skeleton className="w-full h-full rounded-lg" />
            ) : (
              <IncidentDotMap incidents={incidents} />
            )}
          </CardContent>
        </Card>

        {/* Severity Pie */}
        <Card className="border-border/50 bg-card/60" data-testid="severity-chart">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-primary" />
              SEVERITY BREAKDOWN
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-56 w-full rounded" />
            ) : severityData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={severityData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {severityData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "hsl(223 43% 10%)",
                        border: "1px solid hsl(225 25% 18%)",
                        borderRadius: "8px",
                        color: "hsl(210 40% 92%)",
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 mt-1">
                  {severityData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <span style={{ background: d.fill }} className="w-2 h-2 rounded-full" />
                      <span className="text-muted-foreground">{d.name}</span>
                      <span className="font-bold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-56 flex items-center justify-center text-sm text-muted-foreground">
                No data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Corridors + Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Corridors */}
        <Card className="border-border/50 bg-card/60" data-testid="corridors-chart">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Activity className="h-4 w-4 text-primary" />
              TOP AFFECTED CORRIDORS
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-48 w-full rounded" />
            ) : corridorData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={corridorData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(225 25% 16%)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: "#64748b", fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fill: "#94a3b8", fontSize: 11 }} width={90} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(223 43% 10%)",
                      border: "1px solid hsl(225 25% 18%)",
                      borderRadius: "8px",
                      color: "hsl(210 40% 92%)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
                No corridor data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Feed */}
        <Card className="border-border/50 bg-card/60" data-testid="live-feed">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              LIVE ACTIVITY FEED
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {incLoading ? (
              <div className="px-4 space-y-3 py-2">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded" />)}
              </div>
            ) : activeIncidents.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No active incidents
              </div>
            ) : (
              <div className="overflow-y-auto max-h-60 divide-y divide-border/30">
                {activeIncidents.map((inc) => (
                  <div key={inc.id} className="px-4 py-3 hover:bg-muted/20 transition-colors" data-testid={`feed-item-${inc.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {inc.event_type === "planned" ? (
                            <CalendarCheck className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className="text-sm font-medium truncate">
                            {inc.event_cause?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground truncate">{inc.location}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {inc.prediction?.predicted_duration_text ?? "—"}
                          </span>
                        </div>
                      </div>
                      <SeverityBadge severity={inc.prediction?.severity ?? "Low"} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
