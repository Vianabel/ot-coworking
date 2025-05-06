import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Pagination,
    Stack,
    Box,
    Grid
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchCoworkings, deleteCoworking, fetchFilteredCoworkings } from '../../api/coworking';
import {fetchAllLocations} from '../../api/location';
import {fetchCategories} from '../../api/category';
import { fetchFacilityTypes } from '../../api/facilityType';
import {Coworking} from '../../types/coworking';
import {Category} from '../../types/category';
import {Location} from '../../types/location';
import {FacilityType} from '../../types/facilityType';
import AdminCoworkingCard from '../../components/AdminCoworkingCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FilterSidebar from '../../components/FilterSidebar';
import axios from "axios";

const AdminCoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [coworkingToDelete, setCoworkingToDelete] = useState<number | null>(null);
    const navigate = useNavigate();

    // Фильтры и данные для фильтров
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 1
    });

    const [activeFilters, setActiveFilters] = useState<any>({});

    useEffect(() => {
        const loadFilterData = async () => {
            try {
                const [cats, locs, facs] = await Promise.all([
                    fetchCategories(),
                    fetchAllLocations(),
                    fetchFacilityTypes()
                ]);
                setCategories(cats);
                setLocations(locs);
                setFacilityTypes(facs);
            } catch (err) {
                console.error('Error loading filter data:', err);
            }
        };
        loadFilterData();
    }, []);

    const loadData = async (page: number = 1, filters: any = {}) => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchFilteredCoworkings(filters, page, pagination.limit);
            setCoworkings(data);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || 'Failed to load coworkings');
            } else {
                setError('Unknown error occurred');
            }
        } finally {
            setLoading(false);
        }
    };


    const loadPaginatedCoworkings = async (page: number = 1) => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchCoworkings(page, pagination.limit);
            setCoworkings(data);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
        } catch (err) {
            setError('Failed to load coworkings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPaginatedCoworkings(pagination.page);
    }, [pagination.page]);

    const handleDelete = async (id: number) => {
        try {
            await deleteCoworking(id);
            loadPaginatedCoworkings(pagination.page);
        } catch (err) {
            console.error('Error deleting coworking', err);
        }
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && coworkingToDelete !== null) {
            await handleDelete(coworkingToDelete);
        }
        setCoworkingToDelete(null);
    };

    const handleFilterChange = (filters: any) => {
        setActiveFilters(filters);
        loadData(1, filters);
    };

    const handleResetFilters = () => {
        setActiveFilters({});
        loadData(1);
    };

    useEffect(() => {
        loadData(pagination.page, activeFilters);
    }, [pagination.page]);

    return (
        <Container sx={{ mt: 4 }}>
            <Button
                variant="contained"
                color="primary"
                onClick={() => navigate('/admin/dashboard')}
                sx={{ mb: 2 }}
            >
                Back to dashboard
            </Button>

            <Typography variant="h4" align="center" gutterBottom>
                Manage Coworkings
            </Typography>

            <div style={{ display: 'grid', gridTemplateColumns: '25% 75%', gap: '24px' }}>
                {/* Фильтры слева */}
                <div>
                    <FilterSidebar
                        categories={categories}
                        locations={locations}
                        facilityTypes={facilityTypes}
                        onFilterChange={handleFilterChange}
                        onReset={handleResetFilters}
                    />
                </div>

                <div>
                    <Box textAlign="center" mb={2}>
                        <Button
                            variant="contained"
                            color="primary"
                            onClick={() => navigate('/admin/coworkings/add')}
                            sx={{ mb: 2 }}
                        >
                            Add Coworking
                        </Button>
                    </Box>

                    {loading ? (
                        <Typography align="center">Loading coworkings...</Typography>
                    ) : (
                        <>
                            {error && (
                                <Typography color="error" align="center">
                                    {error}
                                </Typography>
                            )}

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                                gap: '16px',
                                marginBottom: '24px'
                            }}>
                                {coworkings.map((cw) => (
                                    <AdminCoworkingCard
                                        key={cw.id}
                                        coworking={cw}
                                        onDelete={(id) => {
                                            setCoworkingToDelete(id);
                                            setDeleteDialogOpen(true);
                                        }}
                                    />
                                ))}
                            </div>

                            {pagination.totalPages > 1 && (
                                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                                    <Stack spacing={2}>
                                        <Pagination
                                            count={pagination.totalPages}
                                            page={pagination.page}
                                            onChange={(e, page) => setPagination(prev => ({ ...prev, page }))}
                                            color="primary"
                                            showFirstButton
                                            showLastButton
                                        />
                                        <Typography align="center">
                                            Page {pagination.page} of {pagination.totalPages}
                                        </Typography>
                                    </Stack>
                                </Box>
                            )}
                        </>
                    )}
                </div>
            </div>

            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={coworkings.find(cw => cw.id === coworkingToDelete)?.name || 'this coworking'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminCoworkingPage;