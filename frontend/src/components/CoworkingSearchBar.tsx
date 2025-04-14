import React from 'react';
import { TextField, Box } from '@mui/material';

interface CoworkingSearchBarProps {
    searchTerm: string;
    onSearchTermChange: (term: string) => void;
}

const CoworkingSearchBar: React.FC<CoworkingSearchBarProps> = ({ searchTerm, onSearchTermChange }) => {
    return (
        <Box my={2}>
            <TextField
                fullWidth
                label="Search coworkings..."
                variant="outlined"
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
            />
        </Box>
    );
};

export default CoworkingSearchBar;
