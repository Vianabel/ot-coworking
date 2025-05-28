import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Box,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityTypes, deleteFacilityType } from '../../api/facilityType';
import { fetchFacilityCategories } from '../../api/facilityCategory';
import { FacilityType } from '../../types/facilityType';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityTypeCard from '../../components/AdminFacilityTypeCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminFacilityTypePage: React.FC = () => {
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [categories, setCategories] = useState<FacilityCategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [loading, setLoading] = useState(true);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [facilityTypeToDelete, setFacilityTypeToDelete] = useState<FacilityType | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [typesData, categoriesData] = await Promise.all([
                    fetchFacilityTypes(),
                    fetchFacilityCategories()
                ]);
                setFacilityTypes(typesData);
                setCategories(categoriesData);
            } catch (err) {
                console.error('Error loading data:', err);
                setError('Failed to load data');
            } finally {
                setLoading(false);
                setCategoriesLoading(false);
            }
        };
        loadData();
    }, []);

    const filteredTypes = selectedCategory === 'all'
        ? facilityTypes
        : facilityTypes.filter(ft => ft.facilityCategoryId.toString() === selectedCategory);

    const handleCategoryChange = (event: any) => {
        setSelectedCategory(event.target.value as string);
    };

    const handleDeleteClick = (facilityType: FacilityType) => {
        setFacilityTypeToDelete(facilityType);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && facilityTypeToDelete) {
            try {
                await deleteFacilityType(facilityTypeToDelete.id);
                setFacilityTypes(prev => prev.filter(ft => ft.id !== facilityTypeToDelete.id));
            } catch (err) {
                console.error('Error deleting facility type:', err);
                setError('Failed to delete facility type');
            }
        }
        setFacilityTypeToDelete(null);
    };

    const handleAdd = () => navigate('/admin/facility-types/add');
    const handleBack = () => navigate('/admin/dashboard');

    return (
        <Container sx={{ mt: 4 }}>
            <Button
                variant="contained"
                onClick={handleBack}
                sx={{
                    mb: 2,
                    backgroundColor: '#6c757d',
                    '&:hover': { backgroundColor: '#5a6268' }
                }}
            >
                Вернуться назад
            </Button>

            <Typography variant="h4" align="center" gutterBottom>
                Управление типами оборудования
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <Button variant="contained" color="success" onClick={handleAdd}>
                    Добавить тип оборудования
                </Button>

                <FormControl sx={{ minWidth: 200 }}>
                    <InputLabel>Категория</InputLabel>
                    <Select
                        value={selectedCategory}
                        onChange={handleCategoryChange}
                        label="Категория"
                        disabled={categoriesLoading}
                    >
                        <MenuItem value="all">Все категории</MenuItem>
                        {categories.map(category => (
                            <MenuItem
                                key={category.id}
                                value={category.id.toString()}
                            >
                                {category.name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Box>

            {loading ? (
                <Typography align="center">Loading...</Typography>
            ) : error ? (
                <Typography color="error" align="center">{error}</Typography>
            ) : (
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                    gap: 2,
                    width: '100%'
                }}>
                    {filteredTypes.length === 0 ? (
                        <Typography align="center" sx={{ gridColumn: '1/-1' }}>
                            No facility types found
                        </Typography>
                    ) : (
                        filteredTypes.map(ft => (
                            <AdminFacilityTypeCard
                                key={ft.id}
                                facilityType={ft}
                                onDelete={() => handleDeleteClick(ft)}
                            />
                        ))
                    )}
                </Box>
            )}

            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={facilityTypeToDelete?.id ? `facility type #${facilityTypeToDelete.id}` : 'тип оборудования'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminFacilityTypePage;