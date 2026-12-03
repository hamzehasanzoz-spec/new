export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary font-heading text-sm font-bold text-primary-foreground">
          MB
        </div>
        <div className="h-1 w-24 overflow-hidden rounded-full bg-secondary">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
        <p className="label-mono">Loading your dashboard</p>
      </div>
    </div>
  );
}