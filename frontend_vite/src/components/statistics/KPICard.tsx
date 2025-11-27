import React from "react"
import { Box, Paper, Typography, Skeleton } from "@mui/material"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import TrendingDownIcon from "@mui/icons-material/TrendingDown"
import TrendingFlatIcon from "@mui/icons-material/TrendingFlat"

interface KPICardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: number
  trendLabel?: string
  icon?: React.ReactNode
  color?: string
  loading?: boolean
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  color = "#1976d2",
  loading = false,
}) => {
  const getTrendIcon = () => {
    if (trend === undefined) return null
    if (trend > 0) return <TrendingUpIcon sx={{ color: "#4caf50", fontSize: 20 }} />
    if (trend < 0) return <TrendingDownIcon sx={{ color: "#f44336", fontSize: 20 }} />
    return <TrendingFlatIcon sx={{ color: "#ff9800", fontSize: 20 }} />
  }

  const getTrendColor = () => {
    if (trend === undefined) return "inherit"
    if (trend > 0) return "#4caf50"
    if (trend < 0) return "#f44336"
    return "#ff9800"
  }

  if (loading) {
    return (
      <Paper
        elevation={2}
        sx={{
          p: 3,
          borderRadius: 2,
          height: "100%",
          borderTop: `4px solid ${color}`,
        }}
      >
        <Skeleton variant="text" width="60%" height={24} />
        <Skeleton variant="text" width="80%" height={48} sx={{ mt: 1 }} />
        <Skeleton variant="text" width="40%" height={20} sx={{ mt: 1 }} />
      </Paper>
    )
  }

  return (
    <Paper
      elevation={2}
      sx={{
        p: 3,
        borderRadius: 2,
        height: "100%",
        borderTop: `4px solid ${color}`,
        transition: "transform 0.2s, box-shadow 0.2s",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: 4,
        },
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Typography variant="body2" color="text.secondary" fontWeight={500}>
          {title}
        </Typography>
        {icon && (
            <Box
                sx={{
                    bgcolor: `${color}15`,
                    borderRadius: 1,
                    p: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color,            // задаёт цвет для вложенной SVG через currentColor
                    fontSize: 24,     // задаёт размер шрифта/иконки, если иконка использует em
                }}
            >
                {icon}
            </Box>
        )}
      </Box>

      <Typography variant="h4" fontWeight={700} sx={{ mt: 1, color }}>
        {value}
      </Typography>

      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}

      {trend !== undefined && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
          {getTrendIcon()}
          <Typography variant="body2" sx={{ color: getTrendColor(), fontWeight: 500 }}>
            {trend > 0 ? "+" : ""}
            {trend.toFixed(1)}%
          </Typography>
          {trendLabel && (
            <Typography variant="body2" color="text.secondary">
              {trendLabel}
            </Typography>
          )}
        </Box>
      )}
    </Paper>
  )
}

export default KPICard
