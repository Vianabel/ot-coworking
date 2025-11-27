"use client"

import type React from "react"
import {
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Paper,
  type SelectChangeEvent,
} from "@mui/material"
import FilterListIcon from "@mui/icons-material/FilterList"
import RefreshIcon from "@mui/icons-material/Refresh"

interface DateRangeFilterProps {
  startDate: string
  endDate: string
  period: string
  onStartDateChange: (date: string) => void
  onEndDateChange: (date: string) => void
  onPeriodChange: (period: string) => void
  onApply: () => void
  onReset: () => void
}

const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  startDate,
  endDate,
  period,
  onStartDateChange,
  onEndDateChange,
  onPeriodChange,
  onApply,
  onReset,
}) => {
  const handlePeriodChange = (event: SelectChangeEvent) => {
    onPeriodChange(event.target.value)
  }

  const handlePresetClick = (preset: string) => {
    const today = new Date()
    let start = new Date()

    switch (preset) {
      case "today":
        start = today
        break
      case "week":
        start.setDate(today.getDate() - 7)
        break
      case "month":
        start.setMonth(today.getMonth() - 1)
        break
      case "quarter":
        start.setMonth(today.getMonth() - 3)
        break
      case "year":
        start.setFullYear(today.getFullYear() - 1)
        break
    }

    onStartDateChange(start.toISOString().split("T")[0])
    onEndDateChange(today.toISOString().split("T")[0])
  }

  return (
    <Paper elevation={1} sx={{ p: 2, mb: 3, borderRadius: 2 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
        <TextField
          label="Начало периода"
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          InputLabelProps={{ shrink: true }}
          size="small"
          sx={{ minWidth: 160 }}
        />

        <TextField
          label="Конец периода"
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          InputLabelProps={{ shrink: true }}
          size="small"
          sx={{ minWidth: 160 }}
        />

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Группировка</InputLabel>
          <Select value={period} label="Группировка" onChange={handlePeriodChange}>
            <MenuItem value="day">По дням</MenuItem>
            <MenuItem value="week">По неделям</MenuItem>
            <MenuItem value="month">По месяцам</MenuItem>
            <MenuItem value="quarter">По кварталам</MenuItem>
            <MenuItem value="year">По годам</MenuItem>
          </Select>
        </FormControl>

        <Box sx={{ display: "flex", gap: 1 }}>
          <Button size="small" variant="outlined" onClick={() => handlePresetClick("today")}>
            Сегодня
          </Button>
          <Button size="small" variant="outlined" onClick={() => handlePresetClick("week")}>
            Неделя
          </Button>
          <Button size="small" variant="outlined" onClick={() => handlePresetClick("month")}>
            Месяц
          </Button>
          <Button size="small" variant="outlined" onClick={() => handlePresetClick("quarter")}>
            Квартал
          </Button>
          <Button size="small" variant="outlined" onClick={() => handlePresetClick("year")}>
            Год
          </Button>
        </Box>

        <Box sx={{ display: "flex", gap: 1, ml: "auto" }}>
          <Button variant="contained" startIcon={<FilterListIcon />} onClick={onApply}>
            Применить
          </Button>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={onReset}>
            Сбросить
          </Button>
        </Box>
      </Box>
    </Paper>
  )
}

export default DateRangeFilter
