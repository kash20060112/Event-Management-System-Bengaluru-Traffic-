import { Router } from "express";
import { GeocodeLocationBody } from "@workspace/api-zod";

const GEOCODE_MAP: Record<string, { lat: number; lon: number }> = {
  hebbal: { lat: 13.035, lon: 77.589 },
  bellary: { lat: 13.04, lon: 77.518 },
  madiwala: { lat: 12.924, lon: 77.62 },
  jayanagar: { lat: 12.927, lon: 77.583 },
  "hsr layout": { lat: 12.916, lon: 77.638 },
  koramangala: { lat: 12.935, lon: 77.623 },
  silkboard: { lat: 12.916, lon: 77.623 },
  bellandur: { lat: 12.925, lon: 77.676 },
  chinnaswamy: { lat: 12.978, lon: 77.599 },
  "palace ground": { lat: 12.993, lon: 77.583 },
  "vidhana soudha": { lat: 12.979, lon: 77.59 },
  whitefield: { lat: 12.969, lon: 77.75 },
  marathahalli: { lat: 12.959, lon: 77.701 },
};

const router = Router();

router.post("/geocode", (req, res) => {
  const parse = GeocodeLocationBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: "Invalid request" });
    return;
  }
  const { location } = parse.data;
  const lower = location.toLowerCase();
  let coords = { lat: 12.9716, lon: 77.5946 };
  for (const [key, val] of Object.entries(GEOCODE_MAP)) {
    if (lower.includes(key)) { coords = { lat: val.lat, lon: val.lon }; break; }
  }
  res.json({ success: true, latitude: coords.lat, longitude: coords.lon });
});

router.get("/corridors", (_req, res) => {
  res.json({
    corridors: [
      { value: "Non-corridor", label: "Non-corridor" },
      { value: "ORR East 1", label: "ORR East 1" },
      { value: "ORR East 2", label: "ORR East 2" },
      { value: "ORR North 1", label: "ORR North 1" },
      { value: "ORR North 2", label: "ORR North 2" },
      { value: "ORR West 1", label: "ORR West 1" },
      { value: "Bellary Road 1", label: "Bellary Road 1" },
      { value: "Bellary Road 2", label: "Bellary Road 2" },
      { value: "Tumkur Road", label: "Tumkur Road" },
      { value: "Mysore Road", label: "Mysore Road" },
      { value: "Bannerghata Road", label: "Bannerghata Road" },
      { value: "Hosur Road", label: "Hosur Road" },
      { value: "Magadi Road", label: "Magadi Road" },
      { value: "Old Madras Road", label: "Old Madras Road" },
      { value: "West of Chord Road", label: "West of Chord Road" },
      { value: "CBD 1", label: "CBD 1" },
      { value: "CBD 2", label: "CBD 2" },
      { value: "Old Airport Road", label: "Old Airport Road" },
      { value: "Varthur Road", label: "Varthur Road" },
    ],
  });
});

router.get("/causes", (_req, res) => {
  res.json({
    causes: [
      { value: "vehicle_breakdown", label: "Vehicle Breakdown" },
      { value: "accident", label: "Accident" },
      { value: "tree_fall", label: "Tree Fall" },
      { value: "water_logging", label: "Water Logging" },
      { value: "congestion", label: "Congestion" },
      { value: "pot_holes", label: "Pot Holes" },
      { value: "construction", label: "Construction" },
      { value: "procession", label: "Procession" },
      { value: "protest", label: "Protest" },
    ],
  });
});

router.get("/planned-causes", (_req, res) => {
  res.json({
    causes: [
      { value: "sports_match", label: "Sports Match" },
      { value: "public_event", label: "Public Event" },
      { value: "political_rally", label: "Political Rally" },
      { value: "procession", label: "Procession" },
      { value: "festival", label: "Festival" },
      { value: "marathon", label: "Marathon" },
      { value: "vip_movement", label: "VIP Movement" },
      { value: "construction", label: "Construction" },
    ],
  });
});

export default router;
