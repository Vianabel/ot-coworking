import React, { useState } from 'react';
import {
    Box,
    IconButton,
    Tooltip,
    Typography,
    styled,
    Popover,
} from '@mui/material';
import TelegramIcon from '@mui/icons-material/Telegram';
import FacebookIcon from '@mui/icons-material/Facebook';
import ShareIcon from '@mui/icons-material/Share';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';

const ShareContainer = styled(Box)(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    flexWrap: 'wrap',
    marginTop: theme.spacing(1),
}));

const XIcon = () => (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
);

const VkIcon = () => (
    <svg width="1em" height="1em" viewBox="0 0 44 44" fill="currentColor">
        <path fill="#1976d2" d="M42,37c0,2.762-2.238,5-5,5H11c-2.761,0-5-2.238-5-5V11c0-2.762,2.239-5,5-5h26c2.762,0,5,2.238,5,5 V37z"></path><path fill="#fff" d="M35.937,18.041c0.046-0.151,0.068-0.291,0.062-0.416C35.984,17.263,35.735,17,35.149,17h-2.618 c-0.661,0-0.966,0.4-1.144,0.801c0,0-1.632,3.359-3.513,5.574c-0.61,0.641-0.92,0.625-1.25,0.625C26.447,24,26,23.786,26,23.199 v-5.185C26,17.32,25.827,17,25.268,17h-4.649C20.212,17,20,17.32,20,17.641c0,0.667,0.898,0.827,1,2.696v3.623 C21,24.84,20.847,25,20.517,25c-0.89,0-2.642-3-3.815-6.932C16.448,17.294,16.194,17,15.533,17h-2.643 C12.127,17,12,17.374,12,17.774c0,0.721,0.6,4.619,3.875,9.101C18.25,30.125,21.379,32,24.149,32c1.678,0,1.85-0.427,1.85-1.094 v-2.972C26,27.133,26.183,27,26.717,27c0.381,0,1.158,0.25,2.658,2c1.73,2.018,2.044,3,3.036,3h2.618 c0.608,0,0.957-0.255,0.971-0.75c0.003-0.126-0.015-0.267-0.056-0.424c-0.194-0.576-1.084-1.984-2.194-3.326 c-0.615-0.743-1.222-1.479-1.501-1.879C32.062,25.36,31.991,25.176,32,25c0.009-0.185,0.105-0.361,0.249-0.607 C32.223,24.393,35.607,19.642,35.937,18.041z"></path>
    </svg>
);

interface ShareButtonsProps {
    url?: string;
    title: string;
    description?: string;
}

export const ShareButtons: React.FC<ShareButtonsProps> = ({
                                                              url = typeof window !== 'undefined' ? window.location.href : '',
                                                              title,
                                                              description,
                                                          }) => {
    const [copySuccess, setCopySuccess] = useState(false);
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);
    const encodedDescription = encodeURIComponent(description || title);

    const shareLinks = {
        telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
        x: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        vk: `https://vk.com/share.php?url=${encodedUrl}&title=${encodedTitle}&description=${encodedDescription}`,
    };

    const openShareTab = (link: string) => {
        window.open(link, '_blank', 'noopener,noreferrer');
    };

    const handleCopyLink = async (event: React.MouseEvent<HTMLElement>) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopySuccess(true);
            setAnchorEl(event.currentTarget);
            setTimeout(() => {
                setCopySuccess(false);
                setAnchorEl(null);
            }, 2000);
        } catch (err) {
            console.error('Ошибка копирования:', err);
        }
    };

    const handleClosePopover = () => {
        setAnchorEl(null);
    };

    return (
        <ShareContainer>
            <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
                <ShareIcon fontSize="small" sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                Поделиться:
            </Typography>

            {/* Telegram */}
            <Tooltip title="Telegram">
                <IconButton
                    size="small"
                    onClick={() => openShareTab(shareLinks.telegram)}
                    sx={{
                        color: '#0088cc',
                        '&:hover': { backgroundColor: 'rgba(0,136,204,0.1)' }
                    }}
                >
                    <TelegramIcon fontSize="small" />
                </IconButton>
            </Tooltip>

            {/* X (Twitter) — кастомная иконка */}
            <Tooltip title="X (Twitter)">
                <IconButton
                    size="small"
                    onClick={() => openShareTab(shareLinks.x)}
                    sx={{
                        color: '#000000',
                        '&:hover': { backgroundColor: 'rgba(0,0,0,0.05)' }
                    }}
                >
                    <XIcon />
                </IconButton>
            </Tooltip>

            {/* Facebook */}
            <Tooltip title="Facebook">
                <IconButton
                    size="small"
                    onClick={() => openShareTab(shareLinks.facebook)}
                    sx={{
                        color: '#1877F2',
                        '&:hover': { backgroundColor: 'rgba(24,119,242,0.1)' }
                    }}
                >
                    <FacebookIcon fontSize="small" />
                </IconButton>
            </Tooltip>

            {/* VKontakte — кастомная иконка */}
            <Tooltip title="VKontakte">
                <IconButton
                    size="small"
                    onClick={() => openShareTab(shareLinks.vk)}
                    sx={{
                        color: '#0077FF',
                        '&:hover': { backgroundColor: 'rgba(0,119,255,0.1)' }
                    }}
                >
                    <VkIcon />
                </IconButton>
            </Tooltip>

            {/* Кнопка копирования ссылки */}
            <Tooltip title={copySuccess ? 'Скопировано!' : 'Копировать ссылку'}>
                <IconButton
                    size="small"
                    onClick={handleCopyLink}
                    sx={{
                        color: copySuccess ? 'primary.main' : 'text.secondary',
                        '&:hover': { backgroundColor: 'action.hover' }
                    }}
                >
                    {copySuccess ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                </IconButton>
            </Tooltip>

            <Popover
                open={Boolean(anchorEl)}
                anchorEl={anchorEl}
                onClose={handleClosePopover}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'center',
                }}
                transformOrigin={{
                    vertical: 'top',
                    horizontal: 'center',
                }}
                sx={{
                    pointerEvents: 'none',
                    mt: 1,
                }}
                transitionDuration={200}
            >
                <Box sx={{
                    py: 0.5,
                    px: 1.5,
                    bgcolor: 'primary.main',
                    color: 'white',
                    borderRadius: 1,
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    boxShadow: 1
                }}>
                    Ссылка скопирована
                </Box>
            </Popover>
        </ShareContainer>
    );
};