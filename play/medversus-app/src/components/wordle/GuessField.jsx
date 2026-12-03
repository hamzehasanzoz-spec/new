import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function GuessField({ options, disabled, onGuess }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    const query = value.trim().toLowerCase();
    const pool = query ? options.filter((option) => option.label.toLowerCase().includes(query)) : options;
    return pool.slice(0, 7);
  }, [options, value]);

  const exact = options.find((option) => option.label.toLowerCase() === value.trim().toLowerCase());

  const submit = () => {
    if (!exact || disabled) return;
    onGuess(exact.label);
    setValue("");
    setOpen(false);
    setActive(0);
  };

  const choose = (label) => {
    setValue(label);
    setOpen(false);
    setActive(0);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, matches.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (exact) submit();
      else if (matches[active]) choose(matches[active].label);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder="Search a diagnosis…"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-border/70 bg-background/50 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/50 disabled:opacity-50"
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !exact}
          className="rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Guess
        </button>
      </div>

      {open && !disabled && matches.length > 0 && (
        <ul className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-border/80 bg-popover p-1 shadow-2xl">
          {matches.map((option, index) => (
            <li key={option.label}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option.label)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "w-full rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                  index === active ? "bg-primary/15 text-foreground" : "text-foreground/80 hover:bg-secondary",
                )}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {value.trim() && !exact && (
        <p className="mt-2 text-[11px] text-muted-foreground">Pick a diagnosis from the list so spelling never costs you.</p>
      )}
    </div>
  );
}