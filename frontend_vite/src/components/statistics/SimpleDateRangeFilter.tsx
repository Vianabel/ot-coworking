"use client"

import type React from "react"
import {
    Box,
    TextField,
    Button,
    Paper,
} from "@mui/material"
import FilterListIcon from "@mui/icons-material/FilterList"
import RefreshIcon from "@mui/icons-material/Refresh"

interface SimpleDateRangeFilterProps {
    startDate: string
    endDate: string
    onStartDateChange: (date: string) => void
    onEndDateChange: (date: string) => void
    onApply: () => void
    onReset: () => void
    showPresets?: boolean
}

const SimpleDateRangeFilter: React.FC<SimpleDateRangeFilterProps> = ({
                                                                         startDate,
                                                                         endDate,
                                                                         onStartDateChange,
                                                                         onEndDateChange,
                                                                         onApply,
                                                                         onReset,
                                                                         showPresets = false,
                                                                     }) => {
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

                {showPresets && (
                    <Box sx={{ display: "flex", gap: 1 }}>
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
                )}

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

export default SimpleDateRangeFilter