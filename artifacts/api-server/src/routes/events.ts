import { Router } from "express";
import { RegisterPlannedEventBody } from "@workspace/api-zod";
import { addIncident } from "../lib/incidentStore";
import { predictPlannedImpact } from "../lib/predictionEngine";

const GEOCODE_MAP: Record<string, { lat: number; lon: number }> = {
  chinnaswamy: { lat: 12.978, lon: 77.599 },
  stadium: { lat: 12.978, lon: 77.599 },
  "palace ground": { lat: 12.993, lon: 77.583 },
  "palace grounds": { lat: 12.993, lon: 77.583 },
  jayanagar: { lat: 12.927, lon: 77.583 },
  basavanagudi: { lat: 12.943, lon: 77.577 },
  "freedom park": { lat: 12.978, lon: 77.59 },
  "vidhana soudha": { lat: 12.979, lon: 77.59 },
  kanteerava: { lat: 12.978, lon: 77.599 },
  hebbal: { lat: 13.035, lon: 77.589 },
  bellary: { lat: 13.04, lon: 77.518 },
  koramangala: { lat: 12.935, lon: 77.623 },
  whitefield: { lat: 12.969, lon: 77.75 },
};

function geocode(location: string): { lat: number; lon: number } {
  const lower = location.toLowerCase();
  for (const [key, val] of Object.entries(GEOCODE_MAP)) {
    if (lower.includes(key)) return val;
  }
  return { lat: 12.9716 + (Math.random() - 0.5) * 0.05, lon: 77.5946 + (Math.random() - 0.5) * 0.05 };
}

const router = Router();

router.post("/events/planned", (req, res) => {
  const parse = RegisterPlannedEventBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.message });
    return;
  }
  const data = parse.data;
  const coords = geocode(data.location);

  const prediction = predictPlannedImpact({
    event_name: data.event_name,
    event_cause: data.event_cause,
    location: data.location,
    corridor: data.corridor ?? "Non-corridor",
    date: data.date,
    start_time: data.start_time,
    end_time: data.end_time,
    requires_road_closure: data.requires_road_closure ?? false,
    expected_crowd: data.expected_crowd ?? 0,
  });

  const incident = {
    id: prediction.event_id,
    event_type: "planned" as const,
    event_cause: data.event_cause,
    location: data.location,
    corridor: data.corridor ?? "Non-corridor",
    latitude: coords.lat,
    longitude: coords.lon,
    requires_road_closure: data.requires_road_closure ?? false,
    description: data.description ?? "",
    status: "active" as const,
    reported_at: new Date().toISOString(),
    prediction,
    event_name: data.event_name,
    date: data.date,
    start_time: data.start_time,
    end_time: data.end_time,
  };

  addIncident(incident);
  res.json({ success: true, incident, message: "Planned event registered successfully" });
});

export default router;
