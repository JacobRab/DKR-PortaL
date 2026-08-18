import { Outlet } from "react-router-dom";
import { AppShell } from "./components/AppShell";

export function AgentConsoleLayout() {
  return (
    <AppShell title="DKR-PortaL — Agent Console">
      <Outlet />
    </AppShell>
  );
}
