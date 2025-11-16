import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import CheckIcon from '@mui/icons-material/Check';
import { useCompare } from '../CompareContext';

export const CompareButton: React.FC<{ id: number }> = ({ id }) => {
    const { ids, toggle } = useCompare();
    const isIn = ids.includes(id);

    return (
        <Tooltip title={isIn ? 'Удалить из сравнения' : 'Добавить в сравнение'}>
            <IconButton color={isIn ? 'primary' : 'default'} onClick={(e) => { e.stopPropagation(); toggle(id); }}>
                {isIn ? <CheckIcon /> : <CompareArrowsIcon />}
            </IconButton>
        </Tooltip>
    );
};
