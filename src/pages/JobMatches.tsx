import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Briefcase, MapPin, ExternalLink, Upload, TrendingUp, BarChart3 } from "lucide-react";
import SkillBadge from "@/components/SkillBadge";
import { calculateJobMatch } from "@/lib/resumeParser";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { Tables } from "@/integrations/supabase/types";

interface MatchedJob extends Tables<"jobs"> {
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export default function JobMatches() {
  const { user } = useAuth();
  const [matchedJobs, setMatchedJobs] = useState<MatchedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasResume, setHasResume] = useState(false);
  const [trendData, setTrendData] = useState<{ name: string; count: number }[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetch = async () => {
      // Get latest resume skills
      const { data: resumes } = await supabase
        .from("resumes")
        .select("extracted_skills")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const resumeSkills = resumes?.[0]?.extracted_skills ?? [];
      setHasResume(resumeSkills.length > 0);

      if (resumeSkills.length === 0) {
        setLoading(false);
        return;
      }

      // Get all jobs
      const { data: jobs } = await supabase.from("jobs").select("*");

      if (!jobs) {
        setLoading(false);
        return;
      }

      // Calculate matches
      const matched: MatchedJob[] = jobs.map(job => {
        const { matchPercentage, matchedSkills, missingSkills } = calculateJobMatch(
          resumeSkills,
          job.required_skills ?? []
        );
        return { ...job, matchPercentage, matchedSkills, missingSkills };
      });

      matched.sort((a, b) => b.matchPercentage - a.matchPercentage);
      setMatchedJobs(matched);

      // Calculate skill trends
      const skillCounts: Record<string, number> = {};
      jobs.forEach(job => {
        (job.required_skills ?? []).forEach(skill => {
          skillCounts[skill] = (skillCounts[skill] || 0) + 1;
        });
      });
      const trends = Object.entries(skillCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));
      setTrendData(trends);

      setLoading(false);
    };

    fetch();
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>;
  }

  if (!hasResume) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <Briefcase className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No Resume Analyzed</h2>
        <p className="text-muted-foreground">Upload and analyze your resume to see job matches</p>
        <Button asChild><Link to="/dashboard/upload"><Upload className="mr-2 h-4 w-4" />Upload Resume</Link></Button>
      </div>
    );
  }

  const getMatchColor = (pct: number) => {
    if (pct >= 70) return "hsl(165, 60%, 40%)";
    if (pct >= 40) return "hsl(35, 90%, 55%)";
    return "hsl(0, 72%, 51%)";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Job Recommendations</h1>
        <p className="text-muted-foreground">Matched based on your resume skills ({matchedJobs.length} jobs)</p>
      </div>

      {/* Market Trends */}
      {trendData.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Most In-Demand Skills
            </CardTitle>
            <CardDescription>Frequency across all available job listings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {trendData.map((_, i) => (
                      <Cell key={i} fill={`hsl(${165 + i * 20}, 55%, ${40 + i * 3}%)`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Job Cards */}
      <div className="grid gap-4">
        {matchedJobs.map(job => (
          <Card key={job.id} className="glass-card overflow-hidden">
            <div className="flex">
              {/* Match indicator */}
              <div
                className="w-1.5 shrink-0"
                style={{ backgroundColor: getMatchColor(job.matchPercentage) }}
              />
              <div className="flex-1">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">{job.title}</CardTitle>
                      <CardDescription className="flex items-center gap-3 mt-1">
                        <span className="font-medium">{job.company}</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {job.location}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-lg font-bold" style={{ color: getMatchColor(job.matchPercentage) }}>
                          {job.matchPercentage}%
                        </div>
                        <div className="text-xs text-muted-foreground">match</div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={job.matchPercentage} className="h-2" />

                  <p className="text-sm text-muted-foreground line-clamp-2">{job.description}</p>

                  {job.matchedSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Matched Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.matchedSkills.map(s => <SkillBadge key={s} skill={s} variant="matched" />)}
                      </div>
                    </div>
                  )}

                  {job.missingSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Skills to Learn</p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.missingSkills.map(s => <SkillBadge key={s} skill={s} variant="missing" />)}
                      </div>
                    </div>
                  )}

                  <Button variant="outline" size="sm" asChild>
                    <a href={job.job_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-2 h-3 w-3" />
                      View Job
                    </a>
                  </Button>
                </CardContent>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
