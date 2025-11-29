import React, { useEffect, useState } from 'react';
import {
    Box,
    Button,
    IconButton,
    Typography,
    Backdrop,
    CircularProgress,
    Chip,
    Tooltip,
    Fade,
    Zoom,
    Card,
    CardContent,
    CardMedia,
    Divider,
    Paper
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { useCompare } from '../CompareContext';
import { fetchCategoryById } from '../api/category';
import { fetchLocationById } from '../api/location';
import { Coworking } from '../types/coworking';
import { Category } from '../types/category';
import { Location } from '../types/location';
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3408';

const formatLocation = (loc?: any) => {
    if (!loc) return '—';
    const city = loc.city ?? loc.town ?? loc.locality ?? '';
    const street = loc.street ?? loc.streetName ?? loc.road ?? '';
    const address = loc.address ?? loc.addres ?? loc.fullAddress ?? '';
    const parts = [city, street, address].map(s => (s || '').trim()).filter(Boolean);
    return parts.length ? parts.join(', ') : '—';
};

export const ComparePanel: React.FC = () => {
    const { ids, items, remove, clear, open, setOpen } = useCompare();
    const [categoriesMap, setCategoriesMap] = useState<Record<number, Category>>({});
    const [locationsMap, setLocationsMap] = useState<Record<number, Location>>({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Загружаем категории и адреса только при открытии панели
    useEffect(() => {
        if (!open || items.length === 0) return;
        let active = true;

        (async () => {
            setLoading(true);
            try {
                const categoryIds = Array.from(new Set(items.map(r => r.categoryId).filter(Boolean)));
                const locationIds = Array.from(new Set(items.map(r => r.locationId).filter(Boolean)));

                const [categories, locations] = await Promise.all([
                    Promise.all(categoryIds.map(id => fetchCategoryById(id).catch(() => null))),
                    Promise.all(locationIds.map(id => fetchLocationById(id).catch(() => null)))
                ]);
                if (!active) return;

                const catMap: Record<number, Category> = {};
                categories.forEach(c => { if (c) catMap[(c as any).id] = c; });

                const locMap: Record<number, Location> = {};
                locations.forEach(l => { if (l) locMap[(l as any).id] = l; });

                setCategoriesMap(catMap);
                setLocationsMap(locMap);
            } catch (err) {
                console.error(err);
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => { active = false; };
    }, [open, items]);

    if (!open) return null;

    // Функция для форматирования оборудования
    const formatFacilities = (coworking: Coworking) => {
        if (!coworking.Facilities || coworking.Facilities.length === 0) {
            return '—';
        }

        return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, maxWidth: '100%' }}>
                {coworking.Facilities.slice(0, 4).map((facility, index) => (
                    <Tooltip
                        key={facility.id}
                        title={
                            <Box>
                                <Typography variant="subtitle2">
                                    {facility.FacilityType.FacilityCategory.name}
                                </Typography>
                                {facility.FacilityType.Properties && facility.FacilityType.Properties.length > 0 && (
                                    <Box sx={{ mt: 0.5 }}>
                                        {facility.FacilityType.Properties.map(prop => (
                                            <Typography key={prop.id} variant="caption" display="block">
                                                {prop.name}: {prop.value}
                                            </Typography>
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        }
                        arrow
                    >
                        <Chip
                            label={`${facility.FacilityType.FacilityCategory.name} (${facility.quantity})`}
                            size="small"
                            variant="outlined"
                            sx={{
                                maxWidth: '100%',
                                '& .MuiChip-label': {
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }
                            }}
                        />
                    </Tooltip>
                ))}
                {coworking.Facilities.length > 4 && (
                    <Tooltip
                        title={
                            <Box>
                                {coworking.Facilities.slice(4).map(facility => (
                                    <Typography key={facility.id} variant="body2" display="block">
                                        {facility.FacilityType.FacilityCategory.name} ({facility.quantity})
                                    </Typography>
                                ))}
                            </Box>
                        }
                        arrow
                    >
                        <Chip
                            label={`+${coworking.Facilities.length - 4}`}
                            size="small"
                            color="primary"
                        />
                    </Tooltip>
                )}
            </Box>
        );
    };

    const params = [
        { key: 'name', label: 'Название', render: (c: Coworking) => c.name || '—' },
        { key: 'description', label: 'Описание', render: (c: Coworking) => c.description || '—' },
        { key: 'capacity', label: 'Вместимость', render: (c: Coworking) => c.capacity ?? '—' },
        { key: 'hours', label: 'Часы работы', render: (c: Coworking) =>
                c.openingTime
                    ? `${new Date(c.openingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} - ${new Date(c.closingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`
                    : '—'
        },
        { key: 'dateWhenOpen', label: 'Дата открытия', render: (c: Coworking) => c.dateWhenOpen ? new Date(c.dateWhenOpen).toLocaleDateString('ru-RU') : '—' },
        { key: 'status', label: 'Статус', render: (c: Coworking) => (
                <Chip
                    label={c.status ? 'Открыт' : 'Закрыт'}
                    color={c.status ? 'success' : 'error'}
                    size="small"
                />
            )},
        { key: 'category', label: 'Категория', render: (c: Coworking) => (c.categoryId && categoriesMap[c.categoryId] ? categoriesMap[c.categoryId].name : (c.categoryId ? `#${c.categoryId}` : '—')) },
        { key: 'location', label: 'Адрес', render: (c: Coworking) => (c.locationId && locationsMap[c.locationId] ? formatLocation(locationsMap[c.locationId]) : (c.locationId ? `#${c.locationId}` : '—')) },
        { key: 'price', label: 'Цена в час', render: (c: Coworking) => (
                <Typography variant="h6" color="primary" fontWeight="bold">
                    {c.price.toLocaleString('ru-RU')} ₽
                </Typography>
            )},
        {
            key: 'facilities',
            label: 'Оборудование',
            render: (c: Coworking) => formatFacilities(c)
        },
    ];

    // Рассчитываем общую ширину таблицы с учетом отступов между карточками
    const tableWidth = 220 + (items.length * 320) + ((items.length - 1) * 20);

    return (
        <Fade in={open} timeout={400}>
            <Backdrop open sx={{ zIndex: 1400, color: '#fff' }}>
                <Zoom in={open} timeout={600}>
                    <Paper
                        elevation={24}
                        sx={{
                            width: '95vw',
                            height: '95vh',
                            borderRadius: 3,
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            background: 'linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%)'
                        }}
                    >
                        {/* Header */}
                        <Box
                            sx={{
                                backgroundColor: 'primary.main',
                                color: 'white',
                                p: 3,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <CompareArrowsIcon sx={{ fontSize: 32 }} />
                                <Typography variant="h4" fontWeight={700}>
                                    Сравнение коворкингов
                                </Typography>
                                <Chip
                                    label={ids.length}
                                    variant="outlined"
                                    sx={{
                                        color: 'white',
                                        borderColor: 'white',
                                        fontWeight: 600
                                    }}
                                />
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Button
                                    onClick={() => { clear(); setOpen(false); }}
                                    variant="outlined"
                                    sx={{
                                        color: 'white',
                                        borderColor: 'white',
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        '&:hover': {
                                            backgroundColor: 'rgba(255,255,255,0.1)'
                                        }
                                    }}
                                >
                                    Очистить всё
                                </Button>
                                <IconButton
                                    onClick={() => setOpen(false)}
                                    sx={{
                                        color: 'white',
                                        '&:hover': {
                                            backgroundColor: 'rgba(255,255,255,0.1)'
                                        }
                                    }}
                                >
                                    <CloseIcon />
                                </IconButton>
                            </Box>
                        </Box>

                        <Divider />

                        {/* Loader */}
                        {loading ? (
                            <Box flex={1} display="flex" alignItems="center" justifyContent="center">
                                <Zoom in={true}>
                                    <Box sx={{ textAlign: 'center' }}>
                                        <CircularProgress size={60} thickness={4} />
                                        <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                            Загрузка данных...
                                        </Typography>
                                    </Box>
                                </Zoom>
                            </Box>
                        ) : (
                            <Box display="flex" flexDirection="column" flex={1} sx={{ overflow: 'hidden' }}>
                                {/* Верхняя полоса карточек */}
                                <Box sx={{ overflowX: 'auto', pb: 1, pt: 2 }}>
                                    <Box sx={{
                                        display: 'flex',
                                        alignItems: 'stretch',
                                        minWidth: tableWidth,
                                        marginLeft: '25px',
                                        gap: '60px',
                                        '& > *:first-of-type': {
                                            marginLeft: '-125px'
                                        }
                                    }}>
                                        {/* Заглушка для выравнивания с левой колонкой параметров */}
                                        <Box sx={{ width: 310, flexShrink: 0 }} />

                                        {items.map((c, index) => (
                                            <Zoom
                                                key={c.id}
                                                in={true}
                                                style={{ transitionDelay: `${index * 100}ms` }}
                                            >
                                                <Card
                                                    sx={{
                                                        width: 300,
                                                        flexShrink: 0,
                                                        borderRadius: 3,
                                                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                                        transition: 'all 0.3s ease',
                                                        overflow: 'visible',
                                                        '&:hover': {
                                                            transform: 'translateY(-4px)',
                                                            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                                                        }
                                                    }}
                                                >
                                                    <Box sx={{ position: 'relative' }}>
                                                        <CardMedia
                                                            sx={{
                                                                height: 140,
                                                                objectFit: 'cover'
                                                            }}
                                                            image={
                                                                c.Pictures && c.Pictures.length > 0
                                                                    ? (typeof c.Pictures[0] === 'string'
                                                                            ? (c.Pictures[0] as string)
                                                                            : (() => {
                                                                                const link = (c.Pictures[0] as any).linkToPicture || '';
                                                                                return /^https?:\/\//.test(link) ? link : `${API_URL}${link}`;
                                                                            })()
                                                                    )
                                                                    : '/Image-not-found.png'
                                                            }
                                                            title={c.name}
                                                        />
                                                    </Box>

                                                    <CardContent sx={{ p: 2, pb: 1 }}>
                                                        <Typography
                                                            variant="h6"
                                                            fontWeight={600}
                                                            sx={{
                                                                mb: 1,
                                                                display: '-webkit-box',
                                                                WebkitLineClamp: 2,
                                                                WebkitBoxOrient: 'vertical',
                                                                overflow: 'hidden',
                                                                minHeight: '2.8em'
                                                            }}
                                                        >
                                                            {c.name}
                                                        </Typography>
                                                    </CardContent>

                                                    {/* Контент карточки - только кнопки */}
                                                    <Box sx={{
                                                        p: 2,
                                                        pt: 0,
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        gap: 1
                                                    }}>
                                                        <Button
                                                            variant="contained"
                                                            size="small"
                                                            onClick={() => {
                                                                setOpen(false);
                                                                navigate(`/coworkings/${c.id}`);
                                                            }}
                                                            sx={{
                                                                borderRadius: 2,
                                                                textTransform: 'none',
                                                                fontWeight: 600
                                                            }}
                                                        >
                                                            Открыть
                                                        </Button>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => remove(c.id)}
                                                            sx={{
                                                                backgroundColor: 'error.light',
                                                                color: 'white',
                                                                '&:hover': {
                                                                    backgroundColor: 'error.main',
                                                                    transform: 'scale(1.1)'
                                                                },
                                                                transition: 'all 0.2s ease'
                                                            }}
                                                            aria-label={`Удалить ${c.name} из сравнения`}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Card>
                                            </Zoom>
                                        ))}
                                    </Box>
                                </Box>

                                {/* Табличная область с общей горизонтальной прокруткой */}
                                <Box sx={{ flex: 1, overflow: 'auto', mt: 2, p: 2 }}>
                                    <Box sx={{
                                        minWidth: tableWidth,
                                        borderRadius: 2,
                                        overflow: 'hidden',
                                        boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
                                    }}>
                                        {params.map((param, paramIndex) => (
                                            <Fade
                                                key={param.key}
                                                in={true}
                                                style={{ transitionDelay: `${paramIndex * 50}ms` }}
                                            >
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        borderBottom: '1px solid',
                                                        borderColor: 'divider',
                                                        minHeight: param.key === 'facilities' ? '80px' : '60px',
                                                        alignItems: param.key === 'facilities' ? 'flex-start' : 'stretch',
                                                        backgroundColor: 'background.paper',
                                                        transition: 'all 0.2s ease',
                                                        '&:hover': {
                                                            backgroundColor: 'grey.50'
                                                        }
                                                    }}
                                                >
                                                    {/* Ячейка с названием параметра */}
                                                    <Box
                                                        sx={{
                                                            width: 220,
                                                            flexShrink: 0,
                                                            borderRight: '1px solid',
                                                            borderColor: 'divider',
                                                            p: 2,
                                                            backgroundColor: 'grey.50',
                                                            display: 'flex',
                                                            alignItems: param.key === 'facilities' ? 'flex-start' : 'center'
                                                        }}
                                                    >
                                                        <Typography sx={{
                                                            fontWeight: 600,
                                                            color: 'primary.main'
                                                        }}>
                                                            {param.label}
                                                        </Typography>
                                                    </Box>

                                                    {/* Ячейки со значениями параметров */}
                                                    <Box sx={{
                                                        display: 'flex',
                                                        flex: 1,
                                                        gap: '20px',
                                                        backgroundColor: 'background.paper'
                                                    }}>
                                                        {items.map((c, index) => (
                                                            <Box
                                                                key={c.id}
                                                                sx={{
                                                                    width: 320,
                                                                    flexShrink: 0,
                                                                    p: param.key === 'facilities' ? 2 : 2,
                                                                    display: 'flex',
                                                                    alignItems: param.key === 'facilities' ? 'flex-start' : 'center',
                                                                    borderRight: index < items.length - 1 ? '1px solid' : 'none',
                                                                    borderColor: 'divider'
                                                                }}
                                                            >
                                                                {param.key === 'facilities' ? (
                                                                    param.render(c)
                                                                ) : (
                                                                    <Typography sx={{
                                                                        whiteSpace: 'normal',
                                                                        wordBreak: 'break-word',
                                                                        width: '100%',
                                                                        lineHeight: 1.5
                                                                    }}>
                                                                        {param.render(c)}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        ))}
                                                    </Box>
                                                </Box>
                                            </Fade>
                                        ))}
                                    </Box>
                                </Box>
                            </Box>
                        )}
                    </Paper>
                </Zoom>
            </Backdrop>
        </Fade>
    );
};