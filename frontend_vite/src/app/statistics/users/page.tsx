"use client"
import { ThemeProvider, createTheme } from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"
import UsersStatisticsPage from "../../../pages/Admin/statistics/UsersStatisticsPage"

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#1976d2" },
    secondary: { main: "#9c27b0" },
  },
})

export default function Page() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <UsersStatisticsPage />
    </ThemeProvider>
  )
}
