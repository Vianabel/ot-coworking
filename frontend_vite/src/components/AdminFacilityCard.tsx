import React, { useState } from 'react';
import { Card, CardContent, Typography, Button, TextField, CardActions } from '@mui/material';
import { CoworkingFacility } from '../types/facilityType';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

interface AdminFacilityCardProps {
    facility: CoworkingFacility;
    onUpdate: (data: { facilityTypeId: number, newQuantity: number }) => Promise<void>;
    onDelete: (facilityTypeId: number) => Promise<void>;
}

const AdminFacilityCard: React.FC<AdminFacilityCardProps> = ({ facility, onUpdate, onDelete }) => {
    const [editMode, setEditMode] = useState(false);
    const [quantity, setQuantity] = useState(facility.quantity);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    const handleSave = async () => {
        if (facility.FacilityType?.id) {
            await onUpdate({
                facilityTypeId: facility.FacilityType.id,
                newQuantity: quantity
            });
            setEditMode(false);
        }
    };

    return (
        <Card sx={{ mb: 2 }}>
            <CardContent>
                <Typography variant="h6">
                    {facility.FacilityType?.FacilityCategory?.name || 'Без категории'}
                </Typography>

                {editMode ? (
                    <TextField
                        label="Количество"
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        fullWidth
                        sx={{ mt: 1 }}
                    />
                ) : (
                    <Typography>Количество: {facility.quantity}</Typography>
                )}

                {facility.FacilityType?.Properties?.map(prop => (
                    <Typography key={prop.id}>
                        {prop.name}: {prop.value}
                    </Typography>
                ))}
            </CardContent>

            <CardActions>
                {editMode ? (
                    <>
                        <Button size="small" onClick={handleSave}>Сохранить изменения</Button>
                        <Button size="small" color="inherit" onClick={() => setEditMode(false)}>Не изменять</Button>
                    </>
                ) : (
                    <>
                        <Button size="small" onClick={() => setEditMode(true)}>Изменить</Button>
                        <Button size="small" color="error" onClick={() => setDeleteDialogOpen(true)}>
                            Удалить
                        </Button>
                    </>
                )}
            </CardActions>

            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName="это оборудование"
                onClose={async (confirm) => {
                    if (confirm && facility.FacilityType?.id) { // Проверка существования
                        await onDelete(facility.FacilityType.id);
                    }
                    setDeleteDialogOpen(false);
                }}
            />
        </Card>
    );
};

export default AdminFacilityCard;