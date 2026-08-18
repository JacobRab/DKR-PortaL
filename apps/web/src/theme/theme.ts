import { createTheme } from "@mui/material/styles";

// Placeholder brand palette pending real brand guidelines — a professional, industrial blue
// that reads well for both the internal Agent Console and the customer-facing Portal.
export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#0B5FFF",
    },
    secondary: {
      main: "#1B2A4A",
    },
  },
  shape: {
    borderRadius: 8,
  },
});
