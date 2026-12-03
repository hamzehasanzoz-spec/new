import { createFileRoute, Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingScreen } from "@/components/layout/LoadingScreen";
import { StudentProvider, useStudent } from "@/lib/StudentContext";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <StudentProvider>
      <AuthedFrame />
    </StudentProvider>
  );
}

function AuthedFrame() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { profile, isLoading } = useStudent();

  if (isLoading) return <LoadingScreen />;
  if (pathname === "/welcome") return <Outlet />;
  if (!profile) return <Navigate to="/welcome" replace />;

  return (
    <AppShell profile={profile}>
      <Outlet />
    </AppShell>
  );
}