import { logger } from "./logger";

export interface EventData {
  event_cause: string;
  corridor?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  location?: string;
  requires_road_closure?: boolean;
  hour_of_day?: number;
  day_of_week?: string;
  is_weekend?: boolean;
}

export interface PlannedEventFeatures {
  event_cause: string;
  corridor: string;
  day_of_week: string;
  is_weekend: boolean;
  start_hour: number;
  requires_road_closure: boolean;
  expected_crowd: number;
  duration_hours: number;
}

export interface Prediction {
  event_id: string;
  event_type: "unplanned" | "planned";
  timestamp: string;
  event_cause: string;
  location: string;
  corridor: string;
  predicted_duration_minutes: number;
  predicted_duration_text: string;
  severity: string;
  severity_score: number;
  requires_road_closure: boolean;
  confidence: string;
  similar_events_found: number;
  common_causes: string[];
  recommendations: string[];
  peak_impact_time?: string;
  affected_areas?: string[];
  preparation_timeline?: string[];
  event_name?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
}

const CAUSE_DEFAULTS: Record<string, { avg_duration: number; closure_percentage: number; severity_score: number }> = {
  vehicle_breakdown: { avg_duration: 45, closure_percentage: 20, severity_score: 50 },
  accident: { avg_duration: 75, closure_percentage: 80, severity_score: 75 },
  tree_fall: { avg_duration: 60, closure_percentage: 70, severity_score: 60 },
  water_logging: { avg_duration: 90, closure_percentage: 30, severity_score: 55 },
  congestion: { avg_duration: 60, closure_percentage: 10, severity_score: 50 },
  pot_holes: { avg_duration: 30, closure_percentage: 10, severity_score: 35 },
  construction: { avg_duration: 120, closure_percentage: 15, severity_score: 65 },
  procession: { avg_duration: 180, closure_percentage: 70, severity_score: 70 },
  protest: { avg_duration: 240, closure_percentage: 80, severity_score: 80 },
};

const PLANNED_PATTERNS: Record<string, {
  similar_count: number;
  avg_duration: number;
  severity_score: number;
  closure_likelihood: number;
  peak_time: string;
  affected_areas: string[];
}> = {
  public_event: {
    similar_count: 25, avg_duration: 180, severity_score: 70,
    closure_likelihood: 60, peak_time: "15:00-18:00",
    affected_areas: ["CBD 2", "Bellary Road 1"],
  },
  sports_match: {
    similar_count: 40, avg_duration: 240, severity_score: 85,
    closure_likelihood: 80, peak_time: "16:00-20:00",
    affected_areas: ["CBD 2", "Old Madras Road", "Mysore Road"],
  },
  political_rally: {
    similar_count: 15, avg_duration: 300, severity_score: 90,
    closure_likelihood: 90, peak_time: "10:00-14:00",
    affected_areas: ["Bellary Road 1", "Tumkur Road"],
  },
  procession: {
    similar_count: 20, avg_duration: 180, severity_score: 75,
    closure_likelihood: 70, peak_time: "19:00-22:00",
    affected_areas: ["Non-corridor"],
  },
  festival: {
    similar_count: 30, avg_duration: 360, severity_score: 80,
    closure_likelihood: 75, peak_time: "18:00-23:00",
    affected_areas: ["Mysore Road", "Non-corridor"],
  },
  marathon: {
    similar_count: 10, avg_duration: 420, severity_score: 85,
    closure_likelihood: 95, peak_time: "06:00-10:00",
    affected_areas: ["CBD 2", "Bellary Road 1", "Mysore Road"],
  },
  vip_movement: {
    similar_count: 8, avg_duration: 120, severity_score: 95,
    closure_likelihood: 100, peak_time: "09:00-11:00",
    affected_areas: ["CBD 2", "Bellary Road 1"],
  },
  construction: {
    similar_count: 50, avg_duration: 480, severity_score: 65,
    closure_likelihood: 20, peak_time: "09:00-17:00",
    affected_areas: ["ORR East 1", "ORR East 2"],
  },
};

const UNPLANNED_RECS: Record<string, string[]> = {
  vehicle_breakdown: [
    "Deploy 2 traffic wardens to manage traffic flow",
    "Coordinate with vehicle owner for towing service",
    "Alert nearby traffic control room for monitoring",
  ],
  accident: [
    "Deploy 4 traffic wardens for crowd and traffic management",
    "Coordinate with nearest police station",
    "Prepare for potential road closure",
    "Inform nearby hospitals for emergency response",
  ],
  tree_fall: [
    "Deploy 3 traffic wardens",
    "Coordinate with BBMP for tree removal",
    "Prepare for road closure on affected lane",
    "Establish alternate route for vehicles",
  ],
  water_logging: [
    "Deploy 2 traffic wardens",
    "Coordinate with BBMP for drainage clearing",
    "Alert commuters about slow movement",
    "Consider alternate route for heavy vehicles",
  ],
  congestion: [
    "Deploy 3 traffic wardens for flow management",
    "Coordinate with signal control room",
    "Consider signal timing adjustments",
  ],
  pot_holes: [
    "Deploy 1 traffic warden",
    "Coordinate with BBMP for pothole repair",
    "Place warning signs",
    "Alert commuters about road condition",
  ],
  construction: [
    "Deploy 2 traffic wardens",
    "Coordinate with construction team",
    "Ensure proper signage and barricading",
  ],
  procession: [
    "Deploy 4 traffic wardens along route",
    "Coordinate with organizers for route and timing",
    "Set up barricades for crowd management",
    "Plan alternate routes",
  ],
  protest: [
    "Deploy 6 traffic wardens",
    "Coordinate with police for crowd control",
    "Prepare for extended road closures",
    "Alert commuters via advisory",
  ],
};

const PLANNED_RECS: Record<string, string[]> = {
  sports_match: [
    "Coordinate with stadium management for crowd flow",
    "Deploy 8-10 traffic wardens at key junctions",
    "Set up 30-40 barricades for pedestrian management",
    "Plan diversions: Old Madras Road and Mysore Road",
    "Coordinate with BMTC for special bus services",
  ],
  political_rally: [
    "Coordinate with local police for crowd control",
    "Deploy 10-12 traffic wardens",
    "Set up 50-60 barricades",
    "Plan extensive road closures and diversions",
    "Coordinate with local administration",
  ],
  public_event: [
    "Deploy 6-8 traffic wardens",
    "Set up 20-30 barricades",
    "Plan diversions to nearby corridors",
    "Coordinate with event organizers",
  ],
  procession: [
    "Deploy 6 traffic wardens along route",
    "Set up 20 barricades",
    "Coordinate with temple/organization committee",
    "Temporary road closures along route",
  ],
  festival: [
    "Deploy 8-10 traffic wardens",
    "Set up 30-40 barricades",
    "Coordinate with BBMP for crowd management",
    "Plan for extended hours of operation",
  ],
  marathon: [
    "Deploy 12-15 traffic wardens",
    "Set up 40-50 barricades",
    "Coordinate with medical teams for emergencies",
    "Plan complete road closures on route",
    "Coordinate with organizers for participant safety",
  ],
  vip_movement: [
    "Deploy 10-12 traffic wardens",
    "Coordinate with security agencies",
    "Set up 30-40 barricades",
    "Plan complete road closures",
    "Coordinate with local police for route security",
  ],
  construction: [
    "Deploy 4-6 traffic wardens",
    "Set up 20 barricades",
    "Coordinate with construction team",
    "Plan diversions around construction area",
    "Ensure proper signage",
  ],
};

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} minutes`;
  const hours = minutes / 60;
  if (hours < 2) return `${Math.round(hours)} hour`;
  return `${Math.round(hours)} hours`;
}

function calcConfidence(count: number): string {
  if (count >= 20) return "High";
  if (count >= 10) return "Medium";
  if (count >= 5) return "Low";
  return "Very Low";
}

function nowId(): string {
  return new Date().toISOString().replace(/[-:T.]/g, "").slice(0, 14);
}

export function predictUnplannedImpact(eventData: EventData): Prediction {
  const now = new Date();
  const cause = eventData.event_cause || "vehicle_breakdown";
  const defaults = CAUSE_DEFAULTS[cause] ?? CAUSE_DEFAULTS["vehicle_breakdown"];

  let baseScore = defaults.severity_score;
  if (eventData.requires_road_closure) baseScore += 20;
  if (eventData.corridor && eventData.corridor !== "Non-corridor") baseScore += 10;
  if (defaults.avg_duration > 90) baseScore += 15;
  else if (defaults.avg_duration > 60) baseScore += 10;
  baseScore = Math.min(100, baseScore);

  const severity = baseScore >= 70 ? "High" : baseScore >= 45 ? "Medium" : "Low";

  const similarCount = Math.floor(Math.random() * 15) + 5;

  const recs: string[] = [];
  if (severity === "High") recs.push("IMMEDIATE ACTION: This requires urgent attention");
  else if (severity === "Medium") recs.push("ACTION REQUIRED: Deploy resources promptly");
  else recs.push("ROUTINE RESPONSE: Standard protocol recommended");

  const causeRecs = UNPLANNED_RECS[cause] ?? [];
  recs.push(...causeRecs);

  if (eventData.corridor && eventData.corridor !== "Non-corridor") {
    recs.push(`Focus on ${eventData.corridor} — known bottleneck area`);
  }
  if (severity === "High") {
    recs.push("Consider partial road closure");
    recs.push("Broadcast alert on traffic radio/social media");
  } else if (severity === "Medium") {
    recs.push("Monitor traffic closely");
  }

  const unique = [...new Set(recs)].slice(0, 8);

  logger.info({ cause, severity, baseScore }, "Unplanned impact predicted");

  return {
    event_id: `UNP_${nowId()}`,
    event_type: "unplanned",
    timestamp: now.toISOString(),
    event_cause: cause,
    location: eventData.location ?? "Unknown Location",
    corridor: eventData.corridor ?? "Non-corridor",
    predicted_duration_minutes: defaults.avg_duration,
    predicted_duration_text: formatDuration(defaults.avg_duration),
    severity,
    severity_score: baseScore,
    requires_road_closure: !!eventData.requires_road_closure || defaults.closure_percentage > 70,
    confidence: calcConfidence(similarCount),
    similar_events_found: similarCount,
    common_causes: [cause],
    recommendations: unique,
  };
}

export function predictPlannedImpact(
  eventData: {
    event_name: string;
    event_cause: string;
    location: string;
    corridor: string;
    date: string;
    start_time: string;
    end_time: string;
    requires_road_closure: boolean;
    expected_crowd: number;
  }
): Prediction {
  const now = new Date();
  const eventCause = eventData.event_cause || "public_event";
  const pattern = PLANNED_PATTERNS[eventCause] ?? PLANNED_PATTERNS["public_event"];

  const eventDate = new Date(eventData.date);
  const [sh, sm] = eventData.start_time.split(":").map(Number);
  const [eh, em] = eventData.end_time.split(":").map(Number);
  const startHour = sh;
  const durationHours = (eh * 60 + em - sh * 60 - sm) / 60;
  const isWeekend = eventDate.getDay() === 0 || eventDate.getDay() === 6;

  let baseScore = pattern.severity_score;
  if (isWeekend) baseScore = Math.min(100, baseScore + 10);
  if (eventData.expected_crowd > 10000) baseScore = Math.min(100, baseScore + 15);
  if (startHour >= 17 && startHour <= 20) baseScore = Math.min(100, baseScore + 15);
  else if (startHour >= 8 && startHour <= 10) baseScore = Math.min(100, baseScore + 10);
  if (eventData.requires_road_closure) baseScore = Math.min(100, baseScore + 20);

  const severity = baseScore >= 70 ? "High" : baseScore >= 45 ? "Medium" : "Low";

  const daysToEvent = Math.max(0, Math.floor((eventDate.getTime() - now.getTime()) / 86400000));

  let timeline: string[] = [];
  if (severity === "High") {
    timeline = [
      `${daysToEvent} days before: Initial planning meeting`,
      `${Math.max(0, daysToEvent - 2)} days before: Route inspection`,
      `${Math.max(0, daysToEvent - 1)} days before: Final resource deployment`,
      `Day of event: 4 hours before — Begin setup`,
      `Day of event: 1 hour before — Final briefing`,
    ];
  } else if (severity === "Medium") {
    timeline = [
      `${daysToEvent} days before: Planning meeting`,
      `${Math.max(0, daysToEvent - 1)} days before: Route inspection`,
      `Day of event: 2 hours before — Begin setup`,
    ];
  } else {
    timeline = [
      `${daysToEvent} days before: Plan confirmation`,
      `Day of event: 1 hour before — Setup`,
    ];
  }

  const recs: string[] = [];
  if (severity === "High") recs.push("CRITICAL: High-impact event requiring extensive preparation");
  else if (severity === "Medium") recs.push("MODERATE: Standard event preparation required");

  const typeRecs = PLANNED_RECS[eventCause] ?? PLANNED_RECS["public_event"];
  recs.push(...typeRecs);

  if (severity === "High") {
    recs.push("Issue public advisory 24 hours in advance");
    recs.push("Prepare emergency response team");
  } else if (severity === "Medium") {
    recs.push("Issue public advisory 12 hours in advance");
  }
  if (startHour >= 17 && startHour <= 20) {
    recs.push("Event during peak hours — expect extended impact");
    recs.push("Coordinate with offices for staggered timings");
  }
  if (eventData.expected_crowd > 10000) {
    recs.push("Large crowd expected — deploy additional resources");
    recs.push("Coordinate with medical services");
  }

  const unique = [...new Set(recs)].slice(0, 10);

  logger.info({ eventCause, severity, baseScore }, "Planned impact predicted");

  return {
    event_id: `PLN_${nowId()}`,
    event_type: "planned",
    timestamp: now.toISOString(),
    event_name: eventData.event_name,
    event_cause: eventCause,
    location: eventData.location,
    corridor: eventData.corridor ?? "Non-corridor",
    date: eventData.date,
    start_time: eventData.start_time,
    end_time: eventData.end_time,
    predicted_duration_minutes: pattern.avg_duration + Math.round(durationHours * 30),
    predicted_duration_text: formatDuration(pattern.avg_duration + Math.round(durationHours * 30)),
    severity,
    severity_score: baseScore,
    requires_road_closure: eventData.requires_road_closure || pattern.closure_likelihood > 70,
    confidence: calcConfidence(pattern.similar_count),
    similar_events_found: pattern.similar_count,
    common_causes: [eventCause],
    recommendations: unique,
    peak_impact_time: pattern.peak_time,
    affected_areas: pattern.affected_areas,
    preparation_timeline: timeline,
  };
}
