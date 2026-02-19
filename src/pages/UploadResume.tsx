import { useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Upload, FileText, Loader2, CheckCircle, AlertCircle, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { extractTextFromFile } from "@/lib/resumeParser";
import { useNavigate } from "react-router-dom";

export default function UploadResume() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [step, setStep] = useState<"upload" | "analyzing" | "done">("upload");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max file size is 5MB", variant: "destructive" });
      return;
    }

    try {
      setFileName(file.name);
      const text = await extractTextFromFile(file);
      if (text.trim().length < 50) {
        toast({ title: "Too little text", description: "Could not extract enough text. Try pasting your resume below.", variant: "destructive" });
        return;
      }
      setResumeText(text);
      toast({ title: "Resume loaded", description: `Extracted ${text.length} characters from ${file.name}` });
    } catch (err: any) {
      toast({ title: "Extraction failed", description: err.message, variant: "destructive" });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleAnalyze = async () => {
    if (!user || resumeText.trim().length < 50) {
      toast({ title: "Error", description: "Resume text must be at least 50 characters", variant: "destructive" });
      return;
    }

    setAnalyzing(true);
    setStep("analyzing");

    try {
      // Call AI analysis
      const { data: analysisData, error: analysisError } = await supabase.functions.invoke("analyze-resume", {
        body: { resumeText: resumeText.trim() },
      });

      if (analysisError) throw new Error(analysisError.message || "Analysis failed");
      if (analysisData?.error) throw new Error(analysisData.error);

      const skills = analysisData.extracted_skills || [];

      // Save resume
      const { data: resume, error: resumeError } = await supabase
        .from("resumes")
        .insert({
          user_id: user.id,
          resume_text: resumeText.trim(),
          file_name: fileName || "pasted-resume.txt",
          extracted_skills: skills,
        })
        .select()
        .single();

      if (resumeError) throw resumeError;

      // Save insights
      const { error: insightError } = await supabase
        .from("insights")
        .insert({
          user_id: user.id,
          resume_id: resume.id,
          resume_score: analysisData.resume_score || 0,
          summary: analysisData.summary || "",
          experience_level: analysisData.experience_level || "Unknown",
          strengths: analysisData.strengths || [],
          weaknesses: analysisData.weaknesses || [],
          missing_skills: analysisData.missing_skills || [],
          recommendations: analysisData.recommendations || [],
        });

      if (insightError) throw insightError;

      setStep("done");
      toast({ title: "Analysis complete!", description: "Your resume has been analyzed successfully." });
      
      setTimeout(() => navigate("/dashboard/insights"), 1500);
    } catch (err: any) {
      console.error("Analysis error:", err);
      toast({ title: "Analysis failed", description: err.message, variant: "destructive" });
      setStep("upload");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Upload Resume</h1>
        <p className="text-muted-foreground">Upload a file or paste your resume text for AI analysis</p>
      </div>

      {step === "done" ? (
        <Card className="glass-card">
          <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
            <div className="rounded-full bg-primary/10 p-4">
              <CheckCircle className="h-12 w-12 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Analysis Complete!</h3>
            <p className="text-muted-foreground">Redirecting to your insights...</p>
          </CardContent>
        </Card>
      ) : step === "analyzing" ? (
        <Card className="glass-card">
          <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
            <h3 className="text-xl font-semibold">Analyzing Your Resume</h3>
            <p className="text-muted-foreground text-center max-w-sm">
              Our AI is reviewing your resume for skills, experience, ATS compatibility, and improvement opportunities...
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Drop Zone */}
          <Card
            className={`glass-card cursor-pointer transition-all ${dragOver ? "border-primary ring-2 ring-primary/20" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <CardContent className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="rounded-full bg-primary/10 p-4">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-medium">Drop your resume here or click to browse</p>
                <p className="text-sm text-muted-foreground">Supports PDF, DOCX, TXT (max 5MB)</p>
              </div>
              {fileName && (
                <div className="flex items-center gap-2 rounded-full bg-accent px-4 py-1.5">
                  <FileText className="h-4 w-4 text-accent-foreground" />
                  <span className="text-sm font-medium text-accent-foreground">{fileName}</span>
                </div>
              )}
            </CardContent>
          </Card>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />

          {/* Text area */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-base">Or paste your resume text</CardTitle>
              <CardDescription>Copy and paste the full text of your resume</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here..."
                rows={12}
                className="font-mono text-sm"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {resumeText.length} characters {resumeText.length < 50 && resumeText.length > 0 && (
                    <span className="text-destructive">(minimum 50 required)</span>
                  )}
                </span>
                <Button onClick={handleAnalyze} disabled={resumeText.trim().length < 50 || analyzing}>
                  {analyzing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Analyze Resume
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed">
            <CardContent className="flex items-start gap-3 py-4">
              <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Tips for best results</p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  <li>Include your full resume with all sections</li>
                  <li>PDF files with selectable text work best</li>
                  <li>Scanned images may not parse correctly</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
