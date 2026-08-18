import type { ReactNode } from "react";
import { AppBar, Box, Button, Toolbar, Typography } from "@mui/material";
import { useAuth } from "../../features/auth/useAuth";

interface AppShellProps {
  title: string;
  children: ReactNode;
}

/**
 * Shared chrome used by both the Agent Console and the Customer Portal — one component
 * library/design system, two role-based experiences layered on top of it.
 */
export function AppShell({ title, children }: AppShellProps) {
  const { user, logout } = useAuth();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <AppBar position="static" color="primary" enableColorOnDark>
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography variant="h6" component="div">
            {title}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            {user && (
              <Typography variant="body2">
                {user.firstName} {user.lastName}
              </Typography>
            )}
            <Button color="inherit" onClick={() => void logout()}>
              Log out
            </Button>
          </Box>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flex: 1, p: 3, bgcolor: "grey.50" }}>
        {children}
      </Box>
    </Box>
  );
}
