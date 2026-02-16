import React, { useState } from 'react';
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
    FormGroup,
    FormControlLabel,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Chip, IconButton, TextField
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Category } from '../types/category';
import { FacilityType } from '../types/facilityType';
import { Location } from '../types/location';
import MapPickerModal from './MapPickerModal';
import {Close, Place} from "@mui/icons-material";

interface FilterSidebarProps {
    categories: Category[];
    locations: Location[];
    facilityTypes: FacilityType[];
    onFilterChange: (filters: any) => void;
    onReset: () => void;
}

interface SelectedPoint {
    lat: number;
    lng: number;
    address: string;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
                                                         categories,
                                                         locations,
                                                         facilityTypes,
                                                         onFilterChange,
                                                         onReset
                                                     }) => {
    const [capacity, setCapacity] = useState<number>(0);
    const [priceRange, setPriceRange] = useState<[number, number]>([0, 100]);
    const [selectedCity, setSelectedCity] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number>(0);
    const [selectedFacilities, setSelectedFacilities] = useState<number[]>([]);
    const [showOpen, setShowOpen] = useState<boolean>(false);
    const [showClosed, setShowClosed] = useState<boolean>(false);
    const cities = Array.from(new Set(locations.map(l => l.city))).filter(Boolean);

    const [nearbyLat, setNearbyLat] = useState<number | null>(null);
    const [nearbyLng, setNearbyLng] = useState<number | null>(null);
    const [nearbyRadius, setNearbyRadius] = useState<number>(5);
    const [mapPickerOpen, setMapPickerOpen] = useState(false);
    const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(null);
    const [equipmentExpanded, setEquipmentExpanded] = useState(false);

    const handleMapPick = (lat: number, lng: number, address: string) => {
        setSelectedPoint({ lat, lng, address });
    };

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
        if (showOpen && !showClosed) status = true;
        else if (!showOpen && showClosed) status = false;

        onFilterChange({
            capacity,
            minPrice: priceRange[0],
            maxPrice: priceRange[1],
            city: selectedCity,
            categoryId: selectedCategory,
            facilityTypeIds: selectedFacilities,
            status,
            lat: nearbyLat,
            lng: nearbyLng,
            radius: nearbyLat && nearbyLng ? nearbyRadius : undefined,
        });
    };

    const handleReset = () => {
        setCapacity(0);
        setPriceRange([0, 100]);
        setSelectedCity('');
        setSelectedCategory(0);
        setSelectedFacilities([]);
        setShowOpen(false);
        setShowClosed(false);
        setNearbyLat(null);
        setNearbyLng(null);
        setNearbyRadius(5);
        onReset();
    };

    const handleCategorySelect = (categoryName: string, selected: boolean) => {
        const categoryFacilities = groupedFacilities[categoryName];
        if (selected) {
            const newFacilities = [...selectedFacilities];
            categoryFacilities.forEach(facility => {
                if (!newFacilities.includes(facility.id)) {
                    newFacilities.push(facility.id);
                }
            });
            setSelectedFacilities(newFacilities);
        } else {
            const categoryIds = categoryFacilities.map(f => f.id);
            setSelectedFacilities(selectedFacilities.filter(id => !categoryIds.includes(id)));
        }
    };

    const isCategorySelected = (categoryName: string) => {
        const categoryFacilities = groupedFacilities[categoryName];
        return categoryFacilities.every(facility =>
            selectedFacilities.includes(facility.id)
        );
    };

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
                    max={100}
                    step={1}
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

            <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>Поиск рядом с точкой</Typography>
                <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<Place />}
                    onClick={() => setMapPickerOpen(true)}
                >
                    {selectedPoint ? 'Изменить точку' : 'Указать на карте'}
                </Button>
                {selectedPoint && (
                    <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography
                            variant="body2"
                            sx={{
                                maxWidth: 200,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {selectedPoint.address}
                        </Typography>
                        <IconButton size="small" onClick={() => setSelectedPoint(null)}>
                            <Close fontSize="small" />
                        </IconButton>
                    </Box>
                )}
                <TextField
                    label="Радиус (км)"
                    type="number"
                    value={nearbyRadius}
                    onChange={(e) => setNearbyRadius(Number(e.target.value))}
                    fullWidth
                    margin="dense"
                    inputProps={{ min: 0.1, step: 0.1 }}
                    disabled={!selectedPoint}
                />
            </Box>

            <MapPickerModal
                open={mapPickerOpen}
                initialLat={selectedPoint?.lat || 53.9}
                initialLng={selectedPoint?.lng || 27.56}
                onClose={() => setMapPickerOpen(false)}
                onConfirm={handleMapPick}
            />

            <Accordion
                expanded={equipmentExpanded}
                onChange={() => setEquipmentExpanded(!equipmentExpanded)}
                sx={{ mb: 3, border: 'none', boxShadow: 'none', '&:before': { display: 'none' } }}
            >
                <AccordionSummary
                    expandIcon={<ExpandMoreIcon />}
                    sx={{ px: 0 }}
                >
                    <Typography component="legend" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        Оборудование
                        {selectedFacilities.length > 0 && (
                            <Chip label={selectedFacilities.length} size="small" color="primary" />
                        )}
                    </Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 0 }}>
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
                                        <Typography variant="subtitle2">{categoryName}</Typography>
                                        <Chip label={facilities.length} size="small" variant="outlined" sx={{ ml: 'auto', mr: 1 }} />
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
                                                                {facility.Properties.map(prop => `${prop.name}: ${prop.value}`).join(', ')}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                }
                                                sx={{
                                                    mb: 0.5,
                                                    '& .MuiFormControlLabel-label': { flex: 1 }
                                                }}
                                            />
                                        ))}
                                    </FormGroup>
                                </AccordionDetails>
                            </Accordion>
                        );
                    })}
                </AccordionDetails>
            </Accordion>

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