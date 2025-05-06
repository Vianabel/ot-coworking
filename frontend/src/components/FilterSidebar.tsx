import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Slider,
    Button,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Checkbox,
    ListItemText,
    FormGroup,
    FormControlLabel
} from '@mui/material';
import { Category } from '../types/category';
import { FacilityType } from '../types/facilityType';
import { Location } from '../types/location';

interface FilterSidebarProps {
    categories: Category[];
    locations: Location[];
    facilityTypes: FacilityType[];
    onFilterChange: (filters: any) => void;
    onReset: () => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
                                                         categories,
                                                         locations,
                                                         facilityTypes,
                                                         onFilterChange,
                                                         onReset
                                                     }) => {
    const [capacity, setCapacity] = useState<number>(0);
    const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
    const [selectedCity, setSelectedCity] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number>(0);
    const [selectedFacilities, setSelectedFacilities] = useState<number[]>([]);

    // Загрузка уникальных городов
    const cities = Array.from(new Set(locations.map(l => l.city))).filter(Boolean);

    const handleApplyFilters = () => {
        onFilterChange({
            capacity,
            minPrice: priceRange[0],
            maxPrice: priceRange[1],
            city: selectedCity,
            categoryId: selectedCategory,
            facilityTypeIds: selectedFacilities
        });
    };

    const handleReset = () => {
        setCapacity(0);
        setPriceRange([0, 10000]);
        setSelectedCity('');
        setSelectedCategory(0);
        setSelectedFacilities([]);
        onReset();
    };

    return (
        <Box sx={{ width: 300, p: 2, borderRight: '1px solid #ddd' }}>
            <Typography variant="h6" gutterBottom>
                Filters
            </Typography>

            {/* Capacity */}
            <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>Minimum Capacity</Typography>
                <Slider
                    value={capacity}
                    onChange={(e, value) => setCapacity(value as number)}
                    valueLabelDisplay="auto"
                    min={0}
                    max={100}
                />
            </Box>

            {/* Price Range */}
            <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>Price Range</Typography>
                <Slider
                    value={priceRange}
                    onChange={(e, value) => setPriceRange(value as [number, number])}
                    valueLabelDisplay="auto"
                    min={0}
                    max={10000}
                />
            </Box>

            {/* City Selector */}
            <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>City</InputLabel>
                <Select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value as string)}
                    label="City"
                >
                    {cities.map(city => (
                        <MenuItem key={city} value={city}>{city}</MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Category Selector */}
            <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Category</InputLabel>
                <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as number)}
                    label="Category"
                >
                    {categories.map(category => (
                        <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Facility Types */}
            <FormControl component="fieldset" fullWidth sx={{ mb: 3 }}>
                <Typography component="legend">Facilities</Typography>
                <FormGroup>
                    {facilityTypes.map(facility => (
                        <FormControlLabel
                            key={facility.id}
                            control={
                                <Checkbox
                                    checked={selectedFacilities.includes(facility.id)}
                                    onChange={(e) => {
                                        const newValue = e.target.checked
                                            ? [...selectedFacilities, facility.id]
                                            : selectedFacilities.filter(id => id !== facility.id);
                                        setSelectedFacilities(newValue);
                                    }}
                                />
                            }
                            label={facility.FacilityCategory?.name + ' - ' + facility.Properties?.[0]?.value}
                        />
                    ))}
                </FormGroup>
            </FormControl>

            <Button
                variant="contained"
                color="primary"
                fullWidth
                onClick={handleApplyFilters}
                sx={{ mb: 2 }}
            >
                Apply Filters
            </Button>

            <Button
                variant="outlined"
                color="secondary"
                fullWidth
                onClick={handleReset}
            >
                Reset Filters
            </Button>
        </Box>
    );
};

export default FilterSidebar;