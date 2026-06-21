import { Router } from "express";
import {
  ReportIncidentBody,
  ResolveIncidentParams,
  DeleteIncidentParams,
  ListIncidentsQueryParams,
} from "@workspace/api-zod";
import {
  addIncident,
  filterIncidents,
  resolveIncident,
  deleteIncident,
} from "../lib/incidentStore";
import { predictUnplannedImpact } from "../lib/predictionEngine";

const GEOCODE_MAP: Record<string, { lat: number; lon: number }> = {
  hebbal: { lat: 13.035, lon: 77.589 },
  bellary: { lat: 13.04, lon: 77.518 },
  madiwala: { lat: 12.924, lon: 77.62 },
  kadubisanahalli: { lat: 12.939, lon: 77.695 },
  jayanagar: { lat: 12.927, lon: 77.583 },
  "hsr layout": { lat: 12.916, lon: 77.638 },
  koramangala: { lat: 12.935, lon: 77.623 },
  silkboard: { lat: 12.916, lon: 77.623 },
  agara: { lat: 12.924, lon: 77.65 },
  bellandur: { lat: 12.925, lon: 77.676 },
  chinnaswamy: { lat: 12.978, lon: 77.599 },
  stadium: { lat: 12.978, lon: 77.599 },
  kanteerava: { lat: 12.978, lon: 77.599 },
  "palace ground": { lat: 12.993, lon: 77.583 },
  "vidhana soudha": { lat: 12.979, lon: 77.59 },
  mysore: { lat: 12.936, lon: 77.518 },
  yelahanka: { lat: 13.1, lon: 77.594 },
  whitefield: { lat: 12.969, lon: 77.75 },
  marathahalli: { lat: 12.959, lon: 77.701 },
  electronic: { lat: 12.97, lon: 77.685 },
};

function geocode(location: string): { lat: number; lon: number } {
  const lower = location.toLowerCase();
  for (const [key, val] of Object.entries(GEOCODE_MAP)) {
    if (lower.includes(key)) return val;
  }
  return { lat: 12.9716 + (Math.random() - 0.5) * 0.05, lon: 77.5946 + (Math.random() - 0.5) * 0.05 };
}

const router = Router();

router.get("/incidents", (req, res) => {
  const parse = ListIncidentsQueryParams.safeParse(req.query);
  const params = parse.success ? parse.data : { type: undefined, severity: undefined, status: undefined, corridor: undefined, limit: 50 };
  const incidents = filterIncidents({
    type: params.type,
    severity: params.severity,
    status: params.status,
    corridor: params.corridor,
    limit: params.limit,
  });
  res.json({
    incidents,
    total: incidents.length,
    unplanned_count: incidents.filter((i) => i.event_type === "unplanned").length,
    planned_count: incidents.filter((i) => i.event_type === "planned").length,
  });
});

router.post("/incidents/report", (req, res) => {
  const parse = ReportIncidentBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: "Invalid request body" });
    return;
  }
  const data = parse.data;
  const coords = geocode(data.location ?? "");
  const prediction = predictUnplannedImpact({
    event_cause: data.event_cause,
    corridor: data.corridor,
    location: data.location,
    latitude: data.latitude ?? coords.lat,
    longitude: data.longitude ?? coords.lon,
    requires_road_closure: data.requires_road_closure,
    description: data.description,
  });

  const incident = {
    id: prediction.event_id,
    event_type: "unplanned" as const,
    event_cause: data.event_cause,
    location: data.location ?? "Unknown",
    corridor: data.corridor ?? "Non-corridor",
    latitude: data.latitude ?? coords.lat,
    longitude: data.longitude ?? coords.lon,
    requires_road_closure: data.requires_road_closure ?? false,
    description: data.description ?? "",
    status: "active" as const,
    reported_at: new Date().toISOString(),
    prediction,
  };

  addIncident(incident);
  res.json({ success: true, incident, message: "Incident reported successfully" });
});

router.patch("/incidents/:id/resolve", (req, res) => {
  const parse = ResolveIncidentParams.safeParse(req.params);
  if (!parse.success) {
    res.status(400).json({ success: false, error: "Invalid id" });
    return;
  }
  const ok = resolveIncident(parse.data.id);
  if (!ok) {
    res.status(404).json({ success: false, error: "Incident not found" });
    return;
  }
  res.json({ success: true, message: "Incident resolved" });
});

router.delete("/incidents/:id", (req, res) => {
  const parse = DeleteIncidentParams.safeParse(req.params);
  if (!parse.success) {
    res.status(400).json({ success: false, error: "Invalid id" });
    return;
  }
  const ok = deleteIncident(parse.data.id);
  if (!ok) {
    res.status(404).json({ success: false, error: "Incident not found" });
    return;
  }
  res.json({ success: true, message: "Incident deleted" });
});

export default router;
