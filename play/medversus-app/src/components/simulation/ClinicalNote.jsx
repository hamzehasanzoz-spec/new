import { useEffect, useState } from "react";
import { NotebookPen, Check } from "lucide-react";

export function ClinicalNote({ value, onSave, busy }) {
  const [text, setText] = useState(value || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setText(value || "");
  }, [value]);

  const save = async () => {
    await onSave(text);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <NotebookPen className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />
        <p className="label-mono">Clinical note</p>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
        Write your reasoning while results are pending. It is saved to this case and stays when you come back.
      </p>

      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={5}
        maxLength={4000}
        placeholder="Working diagnosis, what I am watching for, what I will do if he deteriorates…"
        className="mt-2 w-full resize-y rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-[12.5px] leading-relaxed outline-none focus:border-primary/50"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          {text.length}/4000
        </span>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
        >
          {saved ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
          {saved ? "Saved" : "Save note"}
        </button>
      </div>
    </section>
  );
}