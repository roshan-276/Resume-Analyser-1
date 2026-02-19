import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileText, Sparkles, Target, Briefcase, ArrowRight, TrendingUp, Shield } from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "AI Resume Analysis",
    description: "Get instant, detailed feedback on your resume powered by advanced AI models.",
  },
  {
    icon: Target,
    title: "ATS Score",
    description: "See how well your resume scores against Applicant Tracking Systems (0-100).",
  },
  {
    icon: TrendingUp,
    title: "Skill Gap Analysis",
    description: "Discover missing skills and get actionable improvement recommendations.",
  },
  {
    icon: Briefcase,
    title: "Smart Job Matching",
    description: "Get personalized job recommendations matched to your unique skill profile.",
  },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b bg-background/80 backdrop-blur-lg sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <span className="font-bold text-lg">ResumeAI <span className="gradient-text">Pro</span></span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
            <Button asChild>
              <Link to="/auth">Get Started <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container py-20 md:py-32 text-center space-y-8">
        <div className="inline-flex items-center gap-2 rounded-full border bg-muted px-4 py-1.5 text-sm">
          <Sparkles className="h-4 w-4 text-primary" />
          AI-Powered Resume Intelligence
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto leading-tight">
          Analyze Your Resume.{" "}
          <span className="gradient-text">Land Your Dream Job.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          Upload your resume and get instant AI analysis, ATS scoring, skill gap detection, and personalized job recommendations — all in one platform.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button size="lg" asChild>
            <Link to="/auth">
              Start Free Analysis <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="container pb-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="glass-card rounded-xl p-6 space-y-3">
              <div className="inline-flex rounded-lg bg-primary/10 p-2.5">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="border-t bg-muted/30 py-12">
        <div className="container flex flex-col md:flex-row items-center justify-center gap-8 text-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" /> Secure & Private
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4" /> Powered by Advanced AI
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Target className="h-4 w-4" /> ATS Optimized
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} ResumeAI Pro. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
