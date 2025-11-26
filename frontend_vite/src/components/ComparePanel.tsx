import React, { useEffect, useState } from 'react';
import {
    Box,
    Button,
    IconButton,
    Typography,
    Backdrop,
    CircularProgress,
    Chip,
    Tooltip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import { useCompare } from '../CompareContext';
import { fetchCategoryById } from '../api/category';
import { fetchLocationById } from '../api/location';
import { Coworking } from '../types/coworking';
import { Category } from '../types/category';
import { Location } from '../types/location';
import {useNavigate} from "react-router-dom";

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

    // Загружаем категории и локации только при открытии панели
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
    }, [open, items]); // Зависимость от items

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
        { key: 'hours', label: 'Часы открытия', render: (c: Coworking) =>
                c.openingTime
                    ? `${new Date(c.openingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} - ${new Date(c.closingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`
                    : '—'
        },
        { key: 'dateWhenOpen', label: 'Дата открытия', render: (c: Coworking) => c.dateWhenOpen ? new Date(c.dateWhenOpen).toLocaleDateString('ru-RU') : '—' },
        { key: 'status', label: 'Статус', render: (c: Coworking) => (c.status ? 'Открыт' : 'Закрыт') },
        { key: 'category', label: 'Категория', render: (c: Coworking) => (c.categoryId && categoriesMap[c.categoryId] ? categoriesMap[c.categoryId].name : (c.categoryId ? `#${c.categoryId}` : '—')) },
        { key: 'location', label: 'Адрес', render: (c: Coworking) => (c.locationId && locationsMap[c.locationId] ? formatLocation(locationsMap[c.locationId]) : (c.locationId ? `#${c.locationId}` : '—')) },
        { key: 'price', label: 'Цена в час', render: (c: Coworking) => `${c.price.toLocaleString('ru-RU')} ₽` },
        // Новая строка с оборудованием
        {
            key: 'facilities',
            label: 'Оборудование',
            render: (c: Coworking) => formatFacilities(c)
        },
    ];

    // Рассчитываем общую ширину таблицы с учетом отступов между карточками
    const tableWidth = 220 + (items.length * 300) + ((items.length - 1) * 50);

    return (
        <Backdrop open sx={{ zIndex: 1400, color: '#fff' }}>
            <Box
                bgcolor="background.paper"
                color="text.primary"
                sx={{
                    width: '95vw',
                    height: '95vh',
                    borderRadius: 2,
                    p: 2,
                    boxShadow: 24,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                }}
            >
                {/* Header */}
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6">Сравнение коворкингов ({ids.length})</Typography>
                    <Box>
                        <Button onClick={() => { clear(); setOpen(false); }}>Очистить</Button>
                        <IconButton onClick={() => setOpen(false)}><CloseIcon /></IconButton>
                    </Box>
                </Box>

                {/* Loader */}
                {loading ? (
                    <Box flex={1} display="flex" alignItems="center" justifyContent="center">
                        <CircularProgress />
                    </Box>
                ) : (
                    <Box display="flex" flexDirection="column" flex={1} sx={{ overflow: 'hidden' }}>
                        {/* Верхняя полоса карточек */}
                        <Box sx={{ overflowX: 'auto', pb: 1 }}>
                            <Box sx={{
                                display: 'flex',
                                alignItems: 'stretch',
                                minWidth: tableWidth,
                                marginLeft: '25px',      // общий сдвиг контейнера
                                gap: '85px',
                                '& > *:first-of-type': {
                                    marginLeft: '-85px'    // компенсируем для первого ребёнка
                                }
                            }}>
                                {/* Заглушка для выравнивания с левой колонкой параметров */}
                                <Box sx={{ width: 220, flexShrink: 0 }} />

                                {items.map(c => (
                                    <Box
                                        key={c.id}
                                        sx={{
                                            width: 300,
                                            flexShrink: 0,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            borderRadius: 1,
                                            bgcolor: 'background.paper',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            overflow: 'hidden'
                                        }}
                                    >
                                        <Box sx={{ position: 'relative' }}>
                                            <Box sx={{ height: 120, overflow: 'hidden', bgcolor: 'grey.100' }}>
                                                {c.Pictures && c.Pictures.length > 0 ? (
                                                    <img
                                                        src={
                                                            typeof c.Pictures[0] === 'string'
                                                                ? (c.Pictures[0] as string)
                                                                : (() => {
                                                                    const link = (c.Pictures[0] as any).linkToPicture || '';
                                                                    return /^https?:\/\//.test(link) ? link : `${API_URL}${link}`;
                                                                })()
                                                        }
                                                        alt={c.name}
                                                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Typography color="text.secondary">Нет изображения</Typography>
                                                    </Box>
                                                )}
                                            </Box>
                                        </Box>

                                        {/* Контент карточки - только кнопки */}
                                        <Box sx={{
                                            p: 1,
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: 1
                                        }}>
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                onClick={() => {
                                                    setOpen(false);
                                                    navigate(`/coworkings/${c.id}`);
                                                }}
                                            >
                                                Открыть
                                            </Button>
                                            <IconButton
                                                size="small"
                                                onClick={() => remove(c.id)}
                                                sx={{
                                                    bgcolor: 'rgba(0,0,0,0.04)',
                                                    '&:hover': {
                                                        bgcolor: 'rgba(0,0,0,0.08)'
                                                    }
                                                }}
                                                aria-label={`Удалить ${c.name} из сравнения`}
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Box>

                        {/* Табличная область с общей горизонтальной прокруткой */}
                        <Box sx={{ flex: 1, overflow: 'auto', mt: 2 }}>
                            <Box sx={{ minWidth: tableWidth }}>
                                {params.map((param) => (
                                    <Box
                                        key={param.key}
                                        sx={{
                                            display: 'flex',
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            minHeight: param.key === 'facilities' ? '80px' : '60px', // Больше места для оборудования
                                            alignItems: param.key === 'facilities' ? 'flex-start' : 'stretch'
                                        }}
                                    >
                                        {/* Ячейка с названием параметра */}
                                        <Box
                                            sx={{
                                                width: 220,
                                                flexShrink: 0,
                                                borderRight: '1px solid',
                                                borderColor: 'divider',
                                                p: 1.5,
                                                bgcolor: 'background.paper',
                                                display: 'flex',
                                                alignItems: param.key === 'facilities' ? 'flex-start' : 'flex-start'
                                            }}
                                        >
                                            <Typography sx={{ fontWeight: 600 }}>{param.label}</Typography>
                                        </Box>

                                        {/* Ячейки со значениями параметров */}
                                        <Box sx={{ display: 'flex', flex: 1, gap: '50px' }}>
                                            {items.map((c, index) => (
                                                <Box
                                                    key={c.id}
                                                    sx={{
                                                        width: 300,
                                                        flexShrink: 0,
                                                        p: param.key === 'facilities' ? 1 : 1.5, // Меньше отступов для оборудования
                                                        display: 'flex',
                                                        alignItems: param.key === 'facilities' ? 'flex-start' : 'flex-start'
                                                    }}
                                                >
                                                    {param.key === 'facilities' ? (
                                                        // Специальный рендер для оборудования
                                                        param.render(c)
                                                    ) : (
                                                        <Typography sx={{
                                                            whiteSpace: 'normal',
                                                            wordBreak: 'break-word',
                                                            width: '100%'
                                                        }}>
                                                            {param.render(c)}
                                                        </Typography>
                                                    )}
                                                </Box>
                                            ))}
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    </Box>
                )}
            </Box>
        </Backdrop>
    );
};