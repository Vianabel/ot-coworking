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
    FormControlLabel,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Chip
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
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
    const [showOpen, setShowOpen] = useState<boolean>(false);
    const [showClosed, setShowClosed] = useState<boolean>(false);
    const cities = Array.from(new Set(locations.map(l => l.city))).filter(Boolean);

    // Группируем оборудование по категориям
    const groupedFacilities = facilityTypes.reduce((acc, facility) => {
        const categoryName = facility.FacilityCategory?.name || 'Без категории';
        if (!acc[categoryName]) {
            acc[categoryName] = [];
        }
        acc[categoryName].push(facility);
        return acc;
    }, {} as Record<string, typeof facilityTypes>);

    const handleApplyFilters = () => {
        let status: boolean | undefined = undefined;
        if (showOpen && !showClosed)
            status = true;
        else if (!showOpen && showClosed)
            status = false;

        onFilterChange({
            capacity,
            minPrice: priceRange[0],
            maxPrice: priceRange[1],
            city: selectedCity,
            categoryId: selectedCategory,
            facilityTypeIds: selectedFacilities,
            status,
        });
    };

    const handleReset = () => {
        setCapacity(0);
        setPriceRange([0, 10000]);
        setSelectedCity('');
        setSelectedCategory(0);
        setSelectedFacilities([]);
        setShowOpen(false);
        setShowClosed(false);
        onReset();
    };

    // Обработчик выбора/снятия всех оборудований в категории
    const handleCategorySelect = (categoryName: string, selected: boolean) => {
        const categoryFacilities = groupedFacilities[categoryName];
        if (selected) {
            // Добавляем все оборудования категории
            const newFacilities = [...selectedFacilities];
            categoryFacilities.forEach(facility => {
                if (!newFacilities.includes(facility.id)) {
                    newFacilities.push(facility.id);
                }
            });
            setSelectedFacilities(newFacilities);
        } else {
            // Удаляем все оборудования категории
            const categoryIds = categoryFacilities.map(f => f.id);
            setSelectedFacilities(selectedFacilities.filter(id => !categoryIds.includes(id)));
        }
    };

    // Проверяем, выбрана ли вся категория
    const isCategorySelected = (categoryName: string) => {
        const categoryFacilities = groupedFacilities[categoryName];
        return categoryFacilities.every(facility =>
            selectedFacilities.includes(facility.id)
        );
    };

    // Проверяем, частично выбрана ли категория
    const isCategoryPartial = (categoryName: string) => {
        const categoryFacilities = groupedFacilities[categoryName];
        const selectedCount = categoryFacilities.filter(facility =>
            selectedFacilities.includes(facility.id)
        ).length;
        return selectedCount > 0 && selectedCount < categoryFacilities.length;
    };

    return (
        <Box sx={{ width: 300, p: 2, borderRight: '1px solid #ddd' }}>
            <Typography variant="h6" gutterBottom>
                Фильтры
            </Typography>

            <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>Минимальная вместимость: {capacity} чел.</Typography>
                <Slider
                    value={capacity}
                    onChange={(e, value) => setCapacity(value as number)}
                    valueLabelDisplay="auto"
                    min={0}
                    max={100}
                />
            </Box>

            <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>
                    Цена за час: {priceRange[0]} - {priceRange[1]} руб.
                </Typography>
                <Slider
                    value={priceRange}
                    onChange={(e, value) => setPriceRange(value as [number, number])}
                    valueLabelDisplay="auto"
                    min={0}
                    max={10000}
                    step={100}
                />
            </Box>

            <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Город</InputLabel>
                <Select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value as string)}
                    label="Город"
                >
                    <MenuItem value="">Все города</MenuItem>
                    {cities.map(city => (
                        <MenuItem key={city} value={city}>{city}</MenuItem>
                    ))}
                </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Категория коворкинга</InputLabel>
                <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as number)}
                    label="Категория коворкинга"
                >
                    <MenuItem value={0}>Все категории</MenuItem>
                    {categories.map(category => (
                        <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Оборудование с группировкой по категориям */}
            <Box sx={{ mb: 3 }}>
                <Typography component="legend" gutterBottom>
                    Оборудование {selectedFacilities.length > 0 &&
                    <Chip
                        label={selectedFacilities.length}
                        size="small"
                        color="primary"
                        sx={{ ml: 1 }}
                    />
                }
                </Typography>

                {Object.entries(groupedFacilities).map(([categoryName, facilities]) => {
                    const categorySelected = isCategorySelected(categoryName);
                    const categoryPartial = isCategoryPartial(categoryName);

                    return (
                        <Accordion key={categoryName} sx={{ mb: 1 }}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                    <Checkbox
                                        checked={categorySelected}
                                        indeterminate={categoryPartial}
                                        onChange={(e) => handleCategorySelect(categoryName, e.target.checked)}
                                        onClick={(e) => e.stopPropagation()}
                                        sx={{ mr: 1 }}
                                    />
                                    <Typography variant="subtitle2">
                                        {categoryName}
                                    </Typography>
                                    <Chip
                                        label={facilities.length}
                                        size="small"
                                        variant="outlined"
                                        sx={{ ml: 'auto', mr: 1 }}
                                    />
                                </Box>
                            </AccordionSummary>
                            <AccordionDetails>
                                <FormGroup>
                                    {facilities.map(facility => (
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
                                            label={
                                                <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                                    <Typography variant="body2">
                                                        {facility.FacilityCategory?.name}
                                                    </Typography>
                                                    {facility.Properties && facility.Properties.length > 0 && (
                                                        <Typography variant="caption" color="text.secondary">
                                                            {facility.Properties.map(prop =>
                                                                `${prop.name}: ${prop.value}`
                                                            ).join(', ')}
                                                        </Typography>
                                                    )}
                                                </Box>
                                            }
                                            sx={{
                                                mb: 0.5,
                                                '& .MuiFormControlLabel-label': {
                                                    flex: 1
                                                }
                                            }}
                                        />
                                    ))}
                                </FormGroup>
                            </AccordionDetails>
                        </Accordion>
                    );
                })}
            </Box>

            <FormControl component="fieldset" fullWidth sx={{ mb: 3 }}>
                <Typography component="legend">Статус</Typography>
                <FormGroup row>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={showOpen}
                                onChange={e => setShowOpen(e.target.checked)}
                            />
                        }
                        label="Открыто"
                    />
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={showClosed}
                                onChange={e => setShowClosed(e.target.checked)}
                            />
                        }
                        label="Закрыто"
                    />
                </FormGroup>
            </FormControl>

            <Button
                variant="contained"
                color="primary"
                fullWidth
                onClick={handleApplyFilters}
                sx={{ mb: 2 }}
            >
                Применить фильтры
            </Button>

            <Button
                variant="outlined"
                color="secondary"
                fullWidth
                onClick={handleReset}
            >
                Сбросить фильтры
            </Button>
        </Box>
    );
};

export default FilterSidebar;