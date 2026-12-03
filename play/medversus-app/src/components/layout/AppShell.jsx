import { useAuth } from "@/lib/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { getTrack } from "@/data/tracks";

export function AppShell({ children, profile }) {
  const { user, logout } = useAuth();
  const track = getTrack(profile?.track);

  return (
    <div className="min-h-screen">
      <Sidebar profile={profile} user={user} onSignOut={() => logout()} />

      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/50 bg-background/80 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary font-heading text-[10px] font-bold text-primary-foreground">
              MB
            </div>
            <span className="font-heading text-sm font-semibold tracking-tight">Meddy Buddy</span>
          </div>
          <div className="flex items-center gap-2">
            {track && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
                <track.icon className="h-3 w-3 text-primary" strokeWidth={2} />
                {track.label}
              </span>
            )}
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border/80 bg-secondary font-heading text-[10px] font-semibold uppercase">
              {(user?.full_name || "S").slice(0, 1)}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-7 sm:px-6 lg:px-10 lg:pb-16 lg:pt-12">{children}</main>
      </div>

      <MobileTabBar />
    </div>
  );
}