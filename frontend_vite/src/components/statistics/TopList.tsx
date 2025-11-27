import type React from "react"
import {
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Skeleton,
} from "@mui/material"
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents"

interface TopListItem {
  rank: number
  name: string
  value: string | number
  subtitle?: string
  image?: string | null
}

interface TopListProps {
  title: string
  items: TopListItem[]
  loading?: boolean
  valueLabel?: string
  maxItems?: number
}

const TopList: React.FC<TopListProps> = ({ title, items, loading = false, valueLabel, maxItems = 5 }) => {
  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "#FFD700"
      case 2:
        return "#C0C0C0"
      case 3:
        return "#CD7F32"
      default:
        return "#9e9e9e"
    }
  }

  const displayItems = items.slice(0, maxItems)

  return (
    <Paper elevation={2} sx={{ p: 3, borderRadius: 2, height: "100%" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <EmojiEventsIcon sx={{ color: "#FFD700" }} />
        <Typography variant="h6" fontWeight={600}>
          {title}
        </Typography>
      </Box>

      {loading ? (
        <List>
          {[...Array(maxItems)].map((_, index) => (
            <ListItem key={index}>
              <ListItemAvatar>
                <Skeleton variant="circular" width={40} height={40} />
              </ListItemAvatar>
              <ListItemText primary={<Skeleton width="60%" />} secondary={<Skeleton width="40%" />} />
            </ListItem>
          ))}
        </List>
      ) : (
        <List disablePadding>
          {displayItems.map((item) => (
            <ListItem
              key={item.rank}
              sx={{
                borderRadius: 1,
                mb: 1,
                bgcolor: item.rank <= 3 ? `${getRankColor(item.rank)}15` : "transparent",
                "&:hover": {
                  bgcolor: "action.hover",
                },
              }}
            >
              <ListItemAvatar>
                {item.image ? (
                  <Avatar src={item.image} alt={item.name} />
                ) : (
                  <Avatar
                    sx={{
                      bgcolor: getRankColor(item.rank),
                      fontWeight: 700,
                    }}
                  >
                    {item.rank}
                  </Avatar>
                )}
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Typography variant="body1" fontWeight={500}>
                    {item.name}
                  </Typography>
                }
                secondary={item.subtitle}
              />
              <Chip
                label={`${item.value}${valueLabel ? ` ${valueLabel}` : ""}`}
                color={item.rank === 1 ? "primary" : "default"}
                size="small"
              />
            </ListItem>
          ))}
        </List>
      )}
    </Paper>
  )
}

export default TopList
