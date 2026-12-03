import { useRouterState } from "@tanstack/react-router";
import { useGame } from "@/game/GameContext";
import Sidebar from "@/components/layout/Sidebar";
import MobileNav from "@/components/layout/MobileNav";
import TopBar from "@/components/layout/TopBar";

export default function AppShell({ children }) {
  const { faculty } = useGame();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const immersive = pathname.startsWith("/challenge");

  return (
    <div dir="rtl" className="relative min-h-screen bg-[#150F28] text-foreground">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,#2B1D57_0%,#150F28_55%,#100B22_100%)]" />
        <div
          className="absolute -top-56 right-[-12%] h-[34rem] w-[34rem] rounded-full opacity-[0.18] blur-[130px]"
          style={{ background: faculty.accent }}
        />
        <div className="absolute bottom-[-22%] left-[-14%] h-[30rem] w-[30rem] rounded-full bg-[#6C4CE0] opacity-25 blur-[140px]" />
      </div>

      {immersive ? (
        <main
          dir="ltr"
          className="relative mx-auto w-full max-w-3xl px-4 pb-16 pt-6 text-left sm:px-6 lg:pt-10"
        >
          {children}
        </main>
      ) : (
        <>
          <Sidebar />
          <div className="lg:pr-[17.5rem]">
            <TopBar />
            <main
              dir="ltr"
              className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-6 text-left sm:px-6 lg:px-10 lg:pb-16"
            >
              {children}
            </main>
          </div>
          <MobileNav />
        </>
      )}
    </div>
  );
}