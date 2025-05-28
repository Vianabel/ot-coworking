import React from 'react';
import { FormControl, InputLabel, Select, MenuItem, SelectChangeEvent } from '@mui/material';

interface SortSelectProps {
    value: string;
    onChange: (value: string) => void;
}

const SortSelect: React.FC<SortSelectProps> = ({ value, onChange }) => {
    const handleChange = (e: SelectChangeEvent) => {
        onChange(e.target.value);
    };

    return (
        <FormControl size="small" fullWidth>
            <InputLabel id="sort-label">Сортировка</InputLabel>
            <Select
                labelId="sort-label"
                value={value}
                label="Сортировка"
                onChange={handleChange}
            >
                <MenuItem value="">Не сортировать</MenuItem>
                {/*<MenuItem value="rating_desc">По рейтингу (убыв.)</MenuItem>*/}
                <MenuItem value="capacity_desc">По вместимости (убыв.)</MenuItem>
                <MenuItem value="price_asc">По цене (возр.)</MenuItem>
                <MenuItem value="price_desc">По цене (убыв.)</MenuItem>
            </Select>
        </FormControl>
    );
};

export default SortSelect;
