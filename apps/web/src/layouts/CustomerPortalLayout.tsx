import { Outlet } from "react-router-dom";
import { AppShell } from "./components/AppShell";

export function CustomerPortalLayout() {
  return (
    <AppShell title="DKR-PortaL — Customer Portal">
      <Outlet />
    </AppShell>
  );
}
