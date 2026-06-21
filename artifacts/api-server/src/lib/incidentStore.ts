import type { Prediction } from "./predictionEngine";

export interface Incident {
  id: string;
  event_type: "unplanned" | "planned";
  event_cause: string;
  location: string;
  corridor: string;
  latitude: number;
  longitude: number;
  requires_road_closure: boolean;
  description: string;
  status: "active" | "resolved";
  reported_at: string;
  prediction: Prediction;
  event_name?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
}

const incidents: Incident[] = [];

export function addIncident(incident: Incident): void {
  incidents.unshift(incident);
  if (incidents.length > 200) incidents.pop();
}

export function getAllIncidents(): Incident[] {
  return incidents;
}

export function getIncidentById(id: string): Incident | undefined {
  return incidents.find((i) => i.id === i.prediction.event_id ? i.id === id : i.prediction.event_id === id);
}

export function resolveIncident(id: string): boolean {
  const idx = incidents.findIndex(
    (i) => i.id === id || i.prediction.event_id === id
  );
  if (idx === -1) return false;
  incidents[idx].status = "resolved";
  return true;
}

export function deleteIncident(id: string): boolean {
  const idx = incidents.findIndex(
    (i) => i.id === id || i.prediction.event_id === id
  );
  if (idx === -1) return false;
  incidents.splice(idx, 1);
  return true;
}

export function filterIncidents(params: {
  type?: string;
  severity?: string;
  status?: string;
  corridor?: string;
  limit?: number;
}): Incident[] {
  let result = [...incidents];

  if (params.type && params.type !== "all") {
    result = result.filter((i) => i.event_type === params.type);
  }
  if (params.severity) {
    result = result.filter((i) => i.prediction.severity === params.severity);
  }
  if (params.status) {
    result = result.filter((i) => i.status === params.status);
  }
  if (params.corridor) {
    result = result.filter((i) => i.corridor === params.corridor);
  }

  const limit = params.limit ?? 50;
  return result.slice(0, limit);
}

export function getDashboardStats() {
  const all = incidents;
  const active = all.filter((i) => i.status === "active");
  const resolved = all.filter((i) => i.status === "resolved");
  const planned = all.filter((i) => i.event_type === "planned");
  const unplanned = all.filter((i) => i.event_type === "unplanned");
  const high = all.filter((i) => i.prediction.severity === "High");
  const medium = all.filter((i) => i.prediction.severity === "Medium");
  const low = all.filter((i) => i.prediction.severity === "Low");

  // Top corridors
  const corridorMap: Record<string, number> = {};
  all.forEach((i) => {
    if (i.corridor) {
      corridorMap[i.corridor] = (corridorMap[i.corridor] ?? 0) + 1;
    }
  });
  const topCorridors = Object.entries(corridorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([corridor, count]) => ({ corridor, count }));

  // Top causes
  const causeMap: Record<string, number> = {};
  all.forEach((i) => {
    if (i.event_cause) {
      causeMap[i.event_cause] = (causeMap[i.event_cause] ?? 0) + 1;
    }
  });
  const topCauses = Object.entries(causeMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cause, count]) => ({ cause, count }));

  const avgDuration =
    all.length > 0
      ? all.reduce((sum, i) => sum + (i.prediction.predicted_duration_minutes ?? 0), 0) / all.length
      : 0;

  return {
    total_incidents: all.length,
    active_incidents: active.length,
    resolved_incidents: resolved.length,
    planned_count: planned.length,
    unplanned_count: unplanned.length,
    high_severity: high.length,
    severity_breakdown: {
      high: high.length,
      medium: medium.length,
      low: low.length,
    },
    top_corridors: topCorridors,
    top_causes: topCauses,
    avg_duration_minutes: Math.round(avgDuration),
  };
}
