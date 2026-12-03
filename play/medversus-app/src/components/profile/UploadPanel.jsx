import { useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { finalizeStudyMaterial } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

const ACCEPTED = ["pdf", "pptx", "docx"];
const MAX_BYTES = 25 * 1024 * 1024;

export function UploadPanel({ onChanged }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const handleFiles = async (files) => {
    const file = files?.[0];
    if (!file || busy) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED.includes(extension)) {
      setError("Only PDF, PPTX and DOCX files are accepted.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Keep each file under 25 MB.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const record = await base44.entities.StudyMaterial.create({
        title: file.name.replace(/\.[^.]+$/, ""),
        file_name: file.name,
        file_uri,
        file_type: extension,
        file_size: file.size,
        status: "processing",
      });
      await onChanged?.();
      await finalizeStudyMaterial({ data: { id: record.id } });
      await onChanged?.();
    } catch (err) {
      setError(err?.message || "Upload failed. Try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section className="panel animate-rise p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-base font-semibold tracking-tight">Study materials</h2>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Upload your lecture notes and textbooks. They become the knowledge source for your question engine.
        </p>
      </div>

      <label
        htmlFor="material-upload"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-9 text-center transition-colors",
          dragging
            ? "border-primary/60 bg-primary/[0.07]"
            : "border-border/80 bg-background/30 hover:border-primary/40 hover:bg-primary/[0.04]",
        )}
      >
        <input
          ref={inputRef}
          id="material-upload"
          type="file"
          accept=".pdf,.pptx,.docx"
          className="hidden"
          onChange={(event) => handleFiles(event.target.files)}
        />
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/80 bg-secondary/50 text-primary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" strokeWidth={1.8} />}
        </span>
        <p className="mt-3 text-sm font-medium">
          {busy ? "Uploading and indexing…" : "Drop a file here, or browse"}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          PDF, PPTX or DOCX · up to 25 MB · stored privately to your account
        </p>
      </label>

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
    </section>
  );
}