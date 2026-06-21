import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListIncidents,
  useResolveIncident,
  useDeleteIncident,
  useListCorridors,
  getListIncidentsQueryKey,
  getGetDashboardStatsQueryKey,
  ListIncidentsType,
  ListIncidentsSeverity,
  ListIncidentsStatus,
} from "@workspace/api-client-react";
import type { Incident } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Activity, AlertTriangle, CalendarCheck, CheckCircle2,
  Trash2, Search, Filter, MapPin, Clock, RefreshCw, ShieldOff,
} from "lucide-react";

function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    severity === "High"
      ? "bg-red-500/20 text-red-400 border-red-500/40"
      : severity === "Medium"
      ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
      : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${cls}`}>
      {severity}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  return status === "active" ? (
    <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
      Resolved
    </span>
  );
}

function IncidentRow({
  incident,
  onResolve,
  onDelete,
}: {
  incident: Incident;
  onResolve: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const isPlanned = incident.event_type === "planned";
  const causeLabel = incident.event_cause?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const time = new Date(incident.reported_at).toLocaleString("en-IN", {
    dateStyle: "short",
    timeStyle: "short",
  });

  return (
    <div
      className="flex items-start gap-3 px-4 py-3 hover:bg-muted/20 transition-colors border-b border-border/30 last:border-0"
      data-testid={`incident-row-${incident.id}`}
    >
      <div className="mt-0.5 shrink-0">
        {isPlanned ? (
          <CalendarCheck className="h-4 w-4 text-purple-400" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-amber-400" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center flex-wrap gap-2 mb-0.5">
          <span className="text-sm font-medium">{causeLabel}</span>
          {incident.event_name && (
            <span className="text-xs text-muted-foreground border border-border/50 px-1.5 py-0.5 rounded">
              {incident.event_name}
            </span>
          )}
          <SeverityBadge severity={incident.prediction?.severity ?? "Low"} />
          <StatusBadge status={incident.status} />
          {incident.requires_road_closure && (
            <span className="text-xs text-red-400 border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 rounded">
              Road Closure
            </span>
          )}
        </div>
        <div className="flex items-center flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {incident.location}
          </span>
          {incident.corridor && (
            <span className="text-muted-foreground/70">{incident.corridor}</span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {incident.prediction?.predicted_duration_text ?? "—"}
          </span>
          <span className="text-muted-foreground/60">{time}</span>
          {incident.date && (
            <span className="text-purple-400/80">Event: {incident.date}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {incident.status === "active" && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
            onClick={() => onResolve(incident.id)}
            data-testid={`button-resolve-${incident.id}`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
          onClick={() => onDelete(incident.id)}
          data-testid={`button-delete-${incident.id}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export default function IncidentHistory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [corridorFilter, setCorridorFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const queryParams = {
    type: typeFilter !== "all" ? (typeFilter as ListIncidentsType) : undefined,
    severity: severityFilter !== "all" ? (severityFilter as ListIncidentsSeverity) : undefined,
    status: statusFilter !== "all" ? (statusFilter as ListIncidentsStatus) : undefined,
    corridor: corridorFilter !== "all" ? corridorFilter : undefined,
    limit: 100,
  };

  const { data, isLoading, refetch, isRefetching } = useListIncidents(queryParams, {
    query: {
      refetchInterval: 30000,
      queryKey: getListIncidentsQueryKey(queryParams),
    },
  });
  const { data: corridorData } = useListCorridors();

  const resolveMutation = useResolveIncident();
  const deleteMutation = useDeleteIncident();

  const incidents = (data?.incidents ?? []).filter((inc) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      inc.location?.toLowerCase().includes(s) ||
      inc.event_cause?.toLowerCase().includes(s) ||
      inc.event_name?.toLowerCase().includes(s) ||
      inc.corridor?.toLowerCase().includes(s)
    );
  });

  const handleResolve = (id: string) => {
    resolveMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          toast({ title: "Incident resolved" });
        },
        onError: () => toast({ title: "Error resolving incident", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          toast({ title: "Incident deleted" });
        },
        onError: () => toast({ title: "Error deleting incident", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-4" data-testid="incident-history-page">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Incident History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {data?.total ?? 0} total · {data?.incidents?.filter((i) => i.status === "active").length ?? 0} active
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isRefetching}
          data-testid="button-refresh"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="border-border/50 bg-card/60">
        <CardContent className="p-3">
          <div className="flex flex-wrap gap-2 items-center">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />

            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                className="pl-7 h-8 w-48 text-xs"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search"
              />
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-8 w-32 text-xs" data-testid="filter-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="unplanned">Unplanned</SelectItem>
                <SelectItem value="planned">Planned</SelectItem>
              </SelectContent>
            </Select>

            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="h-8 w-32 text-xs" data-testid="filter-severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-32 text-xs" data-testid="filter-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>

            <Select value={corridorFilter} onValueChange={setCorridorFilter}>
              <SelectTrigger className="h-8 w-40 text-xs" data-testid="filter-corridor">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Corridors</SelectItem>
                {corridorData?.corridors?.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(typeFilter !== "all" || severityFilter !== "all" || statusFilter !== "all" || corridorFilter !== "all" || search) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground"
                onClick={() => {
                  setTypeFilter("all");
                  setSeverityFilter("all");
                  setStatusFilter("all");
                  setCorridorFilter("all");
                  setSearch("");
                }}
                data-testid="button-clear-filters"
              >
                Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Incident List */}
      <Card className="border-border/50 bg-card/60">
        <CardHeader className="pb-2 border-b border-border/30">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <span>Showing {incidents.length} incidents</span>
            <span className="ml-auto flex items-center gap-2 text-[10px]">
              <CalendarCheck className="h-3 w-3 text-purple-400" /> Planned
              <AlertTriangle className="h-3 w-3 text-amber-400" /> Unplanned
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border/30">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="px-4 py-3">
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          ) : incidents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShieldOff className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-sm text-muted-foreground">No incidents found</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Try adjusting your filters or report a new incident
              </p>
            </div>
          ) : (
            <div className="overflow-y-auto max-h-[calc(100vh-340px)]">
              {incidents.map((inc) => (
                <IncidentRow
                  key={inc.id}
                  incident={inc}
                  onResolve={handleResolve}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
