import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  useRegisterPlannedEvent,
  useListCorridors,
  useListPlannedCauses,
  getListIncidentsQueryKey,
  getGetDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import type { Incident } from "@workspace/api-client-react";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BANGALORE_LOCATIONS } from "@/lib/bangaloreLocations";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarPlus, MapPin, Clock, ShieldAlert, Lightbulb,
  BarChart3, ArrowRight, Users, RotateCcw, Calendar, Timer,
  AlertTriangle,
} from "lucide-react";

const formSchema = z.object({
  event_name: z.string().min(2, "Enter event name"),
  event_cause: z.string().min(1, "Select event type"),
  location: z.string().min(2, "Enter a location"),
  corridor: z.string().optional(),
  date: z.string().min(1, "Select a date"),
  start_time: z.string().min(1, "Enter start time"),
  end_time: z.string().min(1, "Enter end time"),
  requires_road_closure: z.boolean().default(false),
  expected_crowd: z.coerce.number().min(0).default(0),
  description: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

function SeverityBadge({ severity }: { severity: string | undefined }) {
  const sev = severity ?? "Low";
  const config =
    sev === "High"
      ? { cls: "bg-red-500/20 text-red-400 border-red-500/40", dot: "bg-red-500" }
      : sev === "Medium"
      ? { cls: "bg-amber-500/20 text-amber-400 border-amber-500/40", dot: "bg-amber-500" }
      : { cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40", dot: "bg-emerald-500" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border ${config.cls}`}>
      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
      {sev} Severity
    </span>
  );
}

function PredictionPanel({ incident }: { incident: Incident }) {
  const { prediction } = incident;
  return (
    <div className="space-y-5" data-testid="planned-prediction-panel">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            PROACTIVE IMPACT ANALYSIS
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Based on {prediction.similar_events_found} similar historical events
          </p>
        </div>
        <SeverityBadge severity={prediction.severity ?? undefined} />
      </div>

      {/* Event Details */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <span>{incident.date}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Timer className="h-3.5 w-3.5" />
          <span>{incident.start_time} – {incident.end_time}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          <span className="truncate">{incident.location}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>{prediction.predicted_duration_text}</span>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-muted/30 rounded-lg p-2.5 text-center border border-border/40">
          <ShieldAlert className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-lg font-bold tabular">{Math.round(prediction.severity_score ?? 0)}</div>
          <div className="text-xs text-muted-foreground">Impact Score</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-2.5 text-center border border-border/40">
          <Users className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-sm font-bold">{prediction.confidence}</div>
          <div className="text-xs text-muted-foreground">Confidence</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-2.5 text-center border border-border/40">
          <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-sm font-bold">{prediction.peak_impact_time ?? "—"}</div>
          <div className="text-xs text-muted-foreground">Peak Impact</div>
        </div>
      </div>

      {/* Road closure */}
      {prediction.requires_road_closure && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <span className="text-sm text-red-300">Road closure will be required</span>
        </div>
      )}

      {/* Affected Areas */}
      {prediction.affected_areas && prediction.affected_areas.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> Affected Corridors
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {prediction.affected_areas.map((area, i) => (
              <span key={i} className="bg-blue-500/15 text-blue-300 border border-blue-500/30 text-xs px-2 py-0.5 rounded-full">
                {area}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Preparation Timeline */}
      {prediction.preparation_timeline && prediction.preparation_timeline.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> Preparation Timeline
          </h4>
          <ol className="space-y-1.5">
            {prediction.preparation_timeline.map((step, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                <span className="bg-primary/20 text-primary rounded-full w-4 h-4 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Recommendations */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
          <Lightbulb className="h-3.5 w-3.5" /> Recommendations
        </h4>
        <ul className="space-y-1.5">
          {prediction.recommendations?.slice(0, 6).map((rec, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
              <span className={i === 0 ? "font-medium text-foreground" : "text-muted-foreground"}>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function PlanEvent() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<Incident | null>(null);

  const { data: corridorData, isLoading: corLoading } = useListCorridors();
  const { data: causeData, isLoading: causeLoading } = useListPlannedCauses();
  const registerMutation = useRegisterPlannedEvent();

  const today = new Date().toISOString().split("T")[0];

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      event_name: "",
      event_cause: "",
      location: "",
      corridor: "",
      date: today,
      start_time: "10:00",
      end_time: "14:00",
      requires_road_closure: false,
      expected_crowd: 0,
      description: "",
    },
  });

  const onSubmit = (values: FormData) => {
    registerMutation.mutate(
      {
        data: {
          ...values,
          corridor: values.corridor || undefined,
          expected_crowd: values.expected_crowd || undefined,
        },
      },
      {
        onSuccess: (res) => {
          setResult(res.incident);
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          toast({ title: "Event registered", description: "AI analysis complete." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to register event.", variant: "destructive" });
        },
      }
    );
  };

  const handleReset = () => {
    setResult(null);
    form.reset();
  };

  const loading = corLoading || causeLoading;

  return (
    <div className="max-w-5xl mx-auto" data-testid="plan-event-page">
      <div className="mb-6">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <CalendarPlus className="h-5 w-5 text-purple-400" />
          Register Planned Event
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Pre-register upcoming events to receive proactive traffic management recommendations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card className="border-border/50 bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Event Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="event_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. IPL Match RCB vs MI" data-testid="input-event-name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="event_cause"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-event-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {causeData?.causes?.map((c) => (
                              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Venue / Location *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-event-location">
                              <SelectValue placeholder="Select Bengaluru location" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="max-h-64">
                            {BANGALORE_LOCATIONS.map((loc) => (
                              <SelectItem key={loc.value} value={loc.value}>
                                {loc.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date *</FormLabel>
                          <FormControl>
                            <Input type="date" data-testid="input-date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="expected_crowd"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected Crowd</FormLabel>
                          <FormControl>
                            <Input type="number" min={0} placeholder="0" data-testid="input-crowd" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="start_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time *</FormLabel>
                          <FormControl>
                            <Input type="time" data-testid="input-start-time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="end_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time *</FormLabel>
                          <FormControl>
                            <Input type="time" data-testid="input-end-time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="corridor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nearest Corridor</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-event-corridor">
                              <SelectValue placeholder="Select corridor (optional)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {corridorData?.corridors?.map((c) => (
                              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Any additional details..." rows={2} data-testid="textarea-event-desc" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="requires_road_closure"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-3 space-y-0 rounded-lg border border-border/50 p-3 bg-muted/20">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="checkbox-event-closure" />
                        </FormControl>
                        <div>
                          <FormLabel className="text-sm font-medium">Requires Road Closure</FormLabel>
                          <p className="text-xs text-muted-foreground">Routes will need to be closed</p>
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="submit"
                      disabled={registerMutation.isPending}
                      className="flex-1"
                      data-testid="button-submit-plan"
                    >
                      {registerMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Analyzing...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <BarChart3 className="h-4 w-4" />
                          Get Recommendations
                        </span>
                      )}
                    </Button>
                    {result && (
                      <Button variant="outline" type="button" onClick={handleReset} data-testid="button-reset-plan">
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>

        {/* Prediction */}
        <Card className="border-border/50 bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Proactive Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mb-4">
                  <CalendarPlus className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Register an event to receive<br />proactive planning recommendations.
                </p>
              </div>
            ) : (
              <PredictionPanel incident={result} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
