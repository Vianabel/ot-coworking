import React from 'react';
import { Box, TextField } from '@mui/material';

interface CoworkingFiltersProps {
    minCapacity: number | '';
    onMinCapacityChange: (value: number | '') => void;
}

const CoworkingFilters: React.FC<CoworkingFiltersProps> = ({ minCapacity, onMinCapacityChange }) => {
    return (
        <Box my={2}>
            <TextField
                type="number"
                fullWidth
                label="Минимальная вместимость"
                variant="outlined"
                value={minCapacity}
                onChange={(e) => {
                    const value = e.target.value ? Number(e.target.value) : '';
                    onMinCapacityChange(value);
                }}
            />
        </Box>
    );
};

export default CoworkingFilters;
