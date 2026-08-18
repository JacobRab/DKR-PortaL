import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import type { UserType } from "@dkr/shared";
import { useAuth } from "./useAuth";

interface RequireAuthProps {
  allowedType: UserType;
}

/** Gates a subtree behind authentication + a specific user type (INTERNAL vs CUSTOMER). */
export function RequireAuth({ allowedType }: RequireAuthProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.type !== allowedType) {
    return <Navigate to={user.type === "INTERNAL" ? "/app" : "/portal"} replace />;
  }

  return <Outlet />;
}
