import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { FileText, Sparkles, Briefcase, Upload, TrendingUp, AlertCircle } from "lucide-react";
import ScoreCircle from "@/components/ScoreCircle";
import SkillBadge from "@/components/SkillBadge";
import type { Tables } from "@/integrations/supabase/types";

export default function Dashboard() {
  const { user } = useAuth();
  const [latestInsight, setLatestInsight] = useState<Tables<"insights"> | null>(null);
  const [latestResume, setLatestResume] = useState<Tables<"resumes"> | null>(null);
  const [jobCount, setJobCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    const fetchData = async () => {
      const [insightRes, resumeRes, jobRes] = await Promise.all([
        supabase.from("insights").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
        supabase.from("resumes").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
        supabase.from("jobs").select("id", { count: "exact", head: true }),
      ]);
      
      setLatestInsight(insightRes.data?.[0] ?? null);
      setLatestResume(resumeRes.data?.[0] ?? null);
      setJobCount(jobRes.count ?? 0);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!latestInsight) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="rounded-full bg-primary/10 p-6">
          <Upload className="h-12 w-12 text-primary" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Welcome to ResumeAI Pro</h2>
          <p className="text-muted-foreground max-w-md">
            Upload your resume to get AI-powered analysis, ATS scoring, and personalized job recommendations.
          </p>
        </div>
        <Button asChild size="lg">
          <Link to="/dashboard/upload">
            <Upload className="mr-2 h-5 w-5" />
            Upload Your Resume
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Score + Summary */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="glass-card md:col-span-1">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <ScoreCircle score={latestInsight.resume_score} size="lg" label="ATS Score" />
          </CardContent>
        </Card>

        <Card className="glass-card md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Resume Summary
            </CardTitle>
            <CardDescription>Experience: {latestInsight.experience_level}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/80">{latestInsight.summary}</p>
            {latestResume && (
              <p className="mt-3 text-xs text-muted-foreground">
                File: {latestResume.file_name} • Analyzed {new Date(latestInsight.created_at).toLocaleDateString()}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Skills Found", value: latestResume?.extracted_skills?.length ?? 0, icon: TrendingUp, color: "text-primary" },
          { label: "Strengths", value: latestInsight.strengths?.length ?? 0, icon: Sparkles, color: "text-score-excellent" },
          { label: "Weaknesses", value: latestInsight.weaknesses?.length ?? 0, icon: AlertCircle, color: "text-score-average" },
          { label: "Available Jobs", value: jobCount, icon: Briefcase, color: "text-chart-2" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="glass-card">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-lg bg-muted p-2.5">
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Skills + Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base">Your Skills</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(latestResume?.extracted_skills ?? []).slice(0, 15).map(skill => (
              <SkillBadge key={skill} skill={skill} />
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base">Missing Skills</CardTitle>
            <CardDescription>Industry skills to consider learning</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(latestInsight.missing_skills ?? []).slice(0, 8).map(skill => (
              <SkillBadge key={skill} skill={skill} variant="missing" />
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/dashboard/insights"><Sparkles className="mr-2 h-4 w-4" />View Full Insights</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard/jobs"><Briefcase className="mr-2 h-4 w-4" />View Job Matches</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard/upload"><Upload className="mr-2 h-4 w-4" />Upload New Resume</Link>
        </Button>
      </div>
    </div>
  );
}
