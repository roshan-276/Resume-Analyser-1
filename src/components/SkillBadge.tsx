import { cn } from "@/lib/utils";

interface SkillBadgeProps {
  skill: string;
  variant?: "default" | "matched" | "missing" | "neutral";
}

export default function SkillBadge({ skill, variant = "default" }: SkillBadgeProps) {
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors",
      variant === "default" && "bg-primary/10 text-primary",
      variant === "matched" && "bg-accent text-accent-foreground",
      variant === "missing" && "bg-destructive/10 text-destructive",
      variant === "neutral" && "bg-secondary text-secondary-foreground",
    )}>
      {skill}
    </span>
  );
}
