import type React from "react"
import { Paper, Typography, Box, Skeleton } from "@mui/material"

interface ChartCardProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  height?: number
  loading?: boolean
  action?: React.ReactNode
}

const ChartCard: React.FC<ChartCardProps> = ({ title, subtitle, children, height = 300, loading = false, action }) => {
  return (
    <Paper
      elevation={2}
      sx={{
        p: 3,
        borderRadius: 2,
        height: "100%",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {action && <Box>{action}</Box>}
      </Box>

      {loading ? (
        <Box sx={{ height }}>
          <Skeleton variant="rectangular" width="100%" height="100%" sx={{ borderRadius: 1 }} />
        </Box>
      ) : (
        <Box sx={{ height, width: "100%" }}>{children}</Box>
      )}
    </Paper>
  )
}

export default ChartCard
