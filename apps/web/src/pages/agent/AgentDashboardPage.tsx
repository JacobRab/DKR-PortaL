import { Box, Card, CardContent, Typography } from "@mui/material";
import { useAuth } from "../../features/auth/useAuth";

const PLACEHOLDER_STATS = ["Open tickets", "Pending customer", "Overdue SLA", "Resolved this week"];

export function AgentDashboardPage() {
  const { user } = useAuth();

  return (
    <>
      <Typography variant="h4" gutterBottom>
        Welcome, {user?.firstName}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        This is the internal Agent Console. Ticket management arrives in Phase 1.
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 2 }}>
        {PLACEHOLDER_STATS.map((label) => (
          <Card key={label}>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="h4">—</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>
    </>
  );
}
