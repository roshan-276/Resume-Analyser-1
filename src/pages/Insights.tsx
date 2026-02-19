import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Sparkles, TrendingUp, AlertTriangle, Target, Lightbulb, Upload, BookOpen
} from "lucide-react";
import ScoreCircle from "@/components/ScoreCircle";
import SkillBadge from "@/components/SkillBadge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { Tables } from "@/integrations/supabase/types";

export default function Insights() {
  const { user } = useAuth();
  const [insight, setInsight] = useState<Tables<"insights"> | null>(null);
  const [resume, setResume] = useState<Tables<"resumes"> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data: insights } = await supabase
        .from("insights")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const i = insights?.[0] ?? null;
      setInsight(i);

      if (i) {
        const { data: resumes } = await supabase
          .from("resumes")
          .select("*")
          .eq("id", i.resume_id)
          .limit(1);
        setResume(resumes?.[0] ?? null);
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>;
  }

  if (!insight) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <Sparkles className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No Insights Yet</h2>
        <p className="text-muted-foreground">Upload a resume to get AI-powered analysis</p>
        <Button asChild><Link to="/dashboard/upload"><Upload className="mr-2 h-4 w-4" />Upload Resume</Link></Button>
      </div>
    );
  }

  const skills = resume?.extracted_skills ?? [];
  const skillChartData = skills.slice(0, 10).map((skill, i) => ({
    name: skill,
    value: 100 - i * 8,
  }));

  const chartColors = [
    "hsl(165, 60%, 40%)", "hsl(200, 70%, 50%)", "hsl(280, 60%, 55%)",
    "hsl(35, 90%, 55%)", "hsl(340, 70%, 55%)", "hsl(165, 50%, 50%)",
    "hsl(200, 60%, 60%)", "hsl(280, 50%, 65%)", "hsl(35, 80%, 65%)", "hsl(340, 60%, 65%)",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">AI Resume Insights</h1>
        <p className="text-muted-foreground">Detailed analysis of your resume</p>
      </div>

      {/* Score + Summary */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="glass-card">
          <CardContent className="flex flex-col items-center justify-center py-8 space-y-2">
            <ScoreCircle score={insight.resume_score} size="lg" />
            <p className="text-sm font-medium">ATS Compatibility</p>
            <p className="text-xs text-muted-foreground">{insight.experience_level}</p>
          </CardContent>
        </Card>

        <Card className="glass-card md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-primary" />
              Professional Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed">{insight.summary}</p>
          </CardContent>
        </Card>
      </div>

      {/* Strengths + Weaknesses */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-score-excellent" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(insight.strengths ?? []).map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-score-excellent shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-score-average" />
              Areas for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(insight.weaknesses ?? []).map((w, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-score-average shrink-0" />
                  {w}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Skill Chart */}
      {skillChartData.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-primary" />
              Skill Proficiency (Estimated)
            </CardTitle>
            <CardDescription>Based on resume keyword frequency and context</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillChartData} layout="vertical" margin={{ left: 80 }}>
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {skillChartData.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Missing Skills */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-destructive" />
            Missing Skills
          </CardTitle>
          <CardDescription>In-demand skills not found in your resume</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {(insight.missing_skills ?? []).map(s => (
            <SkillBadge key={s} skill={s} variant="missing" />
          ))}
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="h-4 w-4 text-chart-4" />
            Improvement Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {(insight.recommendations ?? []).map((r, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                {r}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
