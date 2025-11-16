import { useCompare } from '../CompareContext';
import React from 'react';
import { Button, Badge } from '@mui/material';
import CompareIcon from '@mui/icons-material/Compare';

export const CompareToggleBtn: React.FC = () => {
    const { ids, setOpen } = useCompare();

    return (
        <Button
            variant="contained"
            color="primary"
            startIcon={<CompareIcon />}
            onClick={() => setOpen(true)}
        >
            Сравнение{ids.length > 0 ? ` (${ids.length})` : ''}
        </Button>
    );
};
