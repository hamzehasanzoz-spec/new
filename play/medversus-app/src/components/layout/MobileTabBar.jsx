import { Link, useLocation } from "@tanstack/react-router";
import { NAV_ITEMS } from "@/components/layout/nav";
import { cn } from "@/lib/utils";

export function MobileTabBar() {
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-sidebar/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 py-1.5">
        {NAV_ITEMS.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
              <span className="tracking-tight">{item.label === "Daily Simulation" ? "Daily" : item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}