import { useState } from "react";
import { GraduationCap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TutorChat } from "@/components/tutor/TutorChat";
import { cn } from "@/lib/utils";

export function TutorLauncher({ modeName, context, questionId, className }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-5 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/15",
            className,
          )}
        >
          <GraduationCap className="h-4 w-4" />
          Ask the AI tutor
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border/60 px-5 py-3.5 text-left">
          <DialogTitle className="font-heading text-sm font-semibold tracking-tight">
            AI Tutor{modeName ? ` · ${modeName}` : ""}
          </DialogTitle>
          <DialogDescription className="text-[11px] leading-relaxed">
            Grounded in the curated core knowledge base{modeName ? " and this session's reasoning" : ""}.
          </DialogDescription>
        </DialogHeader>
        {open && <TutorChat context={context} questionId={questionId} />}
      </DialogContent>
    </Dialog>
  );
}