import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  useReportIncident,
  useListCorridors,
  useListCauses,
  getListIncidentsQueryKey,
  getGetDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import type { Incident } from "@workspace/api-client-react";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { BANGALORE_LOCATIONS } from "@/lib/bangaloreLocations";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle, MapPin, CheckCircle2, Clock, ShieldAlert,
  Lightbulb, BarChart3, Users, ArrowRight, RotateCcw,
} from "lucide-react";

const formSchema = z.object({
  event_cause: z.string().min(1, "Select a cause"),
  corridor: z.string().optional(),
  location: z.string().min(2, "Enter a location"),
  requires_road_closure: z.boolean().default(false),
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

function ConfidenceBadge({ confidence }: { confidence: string }) {
  const cls =
    confidence === "High"
      ? "text-emerald-400"
      : confidence === "Medium"
      ? "text-amber-400"
      : "text-muted-foreground";
  return <span className={`font-semibold ${cls}`}>{confidence}</span>;
}

function PredictionPanel({ incident }: { incident: Incident }) {
  const { prediction } = incident;
  return (
    <div className="space-y-5" data-testid="prediction-panel">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            AI IMPACT ANALYSIS
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Based on {prediction.similar_events_found} similar historical incidents
          </p>
        </div>
        <SeverityBadge severity={prediction.severity} />
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-muted/30 rounded-lg p-3 text-center border border-border/40">
          <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-lg font-bold tabular">{prediction.predicted_duration_text}</div>
          <div className="text-xs text-muted-foreground">Est. Duration</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-3 text-center border border-border/40">
          <ShieldAlert className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-lg font-bold tabular">{Math.round(prediction.severity_score ?? 0)}</div>
          <div className="text-xs text-muted-foreground">Impact Score</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-3 text-center border border-border/40">
          <Users className="h-4 w-4 text-primary mx-auto mb-1" />
          <div className="text-lg font-bold">
            <ConfidenceBadge confidence={prediction.confidence ?? "Low"} />
          </div>
          <div className="text-xs text-muted-foreground">Confidence</div>
        </div>
      </div>

      {/* Road closure */}
      {prediction.requires_road_closure && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <span className="text-sm text-red-300">Road closure likely required</span>
        </div>
      )}

      {/* Recommendations */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
          <Lightbulb className="h-3.5 w-3.5" /> Recommendations
        </h4>
        <ul className="space-y-1.5">
          {prediction.recommendations?.map((rec, i) => (
            <li key={i} className="flex items-start gap-2 text-sm" data-testid={`rec-${i}`}>
              <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
              <span className={i === 0 ? "font-medium text-foreground" : "text-muted-foreground"}>{rec}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Location & Corridor */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground border-t border-border/30 pt-3">
        <span className="flex items-center gap-1">
          <MapPin className="h-3 w-3" /> {incident.location}
        </span>
        {incident.corridor && (
          <span className="flex items-center gap-1">
            <BarChart3 className="h-3 w-3" /> {incident.corridor}
          </span>
        )}
        <span className="flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Logged
        </span>
      </div>
    </div>
  );
}

export default function ReportIncident() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<Incident | null>(null);

  const { data: corridorData, isLoading: corLoading } = useListCorridors();
  const { data: causeData, isLoading: causeLoading } = useListCauses();

  const reportMutation = useReportIncident();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      event_cause: "",
      corridor: "",
      location: "",
      requires_road_closure: false,
      description: "",
    },
  });

  const onSubmit = (values: FormData) => {
    reportMutation.mutate(
      { data: { ...values, corridor: values.corridor || undefined } },
      {
        onSuccess: (res) => {
          setResult(res.incident);
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          toast({ title: "Incident reported", description: "AI analysis complete." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to report incident.", variant: "destructive" });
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
    <div className="max-w-5xl mx-auto" data-testid="report-incident-page">
      <div className="mb-6">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-400" />
          Report Unplanned Incident
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Log a real-time traffic incident and receive AI-powered impact prediction instantly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card className="border-border/50 bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Incident Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="event_cause"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Cause *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-event-cause">
                              <SelectValue placeholder="Select cause" />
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
                        <FormLabel>Location *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-location">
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

                  <FormField
                    control={form.control}
                    name="corridor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Corridor</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-corridor">
                              <SelectValue placeholder="Select corridor (optional)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {corridorData?.corridors?.map((c) => (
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
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Additional details about the incident..."
                            rows={3}
                            data-testid="textarea-description"
                            {...field}
                          />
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
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-road-closure"
                          />
                        </FormControl>
                        <div>
                          <FormLabel className="text-sm font-medium">Requires Road Closure</FormLabel>
                          <p className="text-xs text-muted-foreground">Check if road must be blocked</p>
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="submit"
                      disabled={reportMutation.isPending}
                      className="flex-1"
                      data-testid="button-submit-report"
                    >
                      {reportMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Analyzing...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <BarChart3 className="h-4 w-4" />
                          Get AI Prediction
                        </span>
                      )}
                    </Button>
                    {result && (
                      <Button variant="outline" type="button" onClick={handleReset} data-testid="button-reset">
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>

        {/* Prediction Result */}
        <Card className="border-border/50 bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Prediction Result
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mb-4">
                  <BarChart3 className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Fill in the form and submit to see<br />the AI impact prediction here.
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
