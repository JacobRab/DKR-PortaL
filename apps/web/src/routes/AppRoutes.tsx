import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth";
import { LoginPage } from "../features/auth/LoginPage";
import { RequireAuth } from "../features/auth/RequireAuth";
import { AgentConsoleLayout } from "../layouts/AgentConsoleLayout";
import { CustomerPortalLayout } from "../layouts/CustomerPortalLayout";
import { AgentDashboardPage } from "../pages/agent/AgentDashboardPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { CustomerDashboardPage } from "../pages/portal/CustomerDashboardPage";

function HomeRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return null;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.type === "INTERNAL" ? "/app" : "/portal"} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth allowedType="INTERNAL" />}>
        <Route element={<AgentConsoleLayout />}>
          <Route path="/app" element={<AgentDashboardPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth allowedType="CUSTOMER" />}>
        <Route element={<CustomerPortalLayout />}>
          <Route path="/portal" element={<CustomerDashboardPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
