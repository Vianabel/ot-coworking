// CompareContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Coworking } from './types/coworking';
import { fetchCoworkingById } from './api/coworking';

type CompareContextValue = {
    ids: number[];
    items: Coworking[];
    add: (id: number) => void;
    remove: (id: number) => void;
    toggle: (id: number) => void;
    clear: () => void;
    open: boolean;
    setOpen: (v: boolean) => void;
};

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [ids, setIds] = useState<number[]>(() => {
        try {
            const raw = localStorage.getItem('compareIds');
            return raw ? JSON.parse(raw) as number[] : [];
        } catch {
            return [];
        }
    });
    const [items, setItems] = useState<Coworking[]>([]);
    const [open, setOpen] = useState(false);

    // Загружаем данные для всех ids при инициализации
    useEffect(() => {
        const loadInitialItems = async () => {
            const results = await Promise.all(ids.map(id => fetchCoworkingById(id)));
            setItems(results.filter(Boolean)); // Фильтруем возможные null/undefined
        };

        if (ids.length > 0) {
            loadInitialItems();
        }
    }, []); // Только при монтировании

    // Сохраняем ids в localStorage
    useEffect(() => {
        localStorage.setItem('compareIds', JSON.stringify(ids));
    }, [ids]);

    const add = async (id: number) => {
        if (ids.includes(id)) return;

        setIds(prev => [...prev, id]);

        // Загружаем данные для нового коворкинга
        try {
            const coworking = await fetchCoworkingById(id);
            setItems(prev => [...prev, coworking]);
        } catch (error) {
            console.error('Failed to fetch coworking for comparison:', error);
            // Если не удалось загрузить, удаляем id из списка
            setIds(prev => prev.filter(x => x !== id));
        }
    };

    const remove = (id: number) => {
        setIds(prev => prev.filter(x => x !== id));
        setItems(prev => prev.filter(item => item.id !== id));
    };

    const toggle = (id: number) => {
        if (ids.includes(id)) {
            remove(id);
        } else {
            add(id);
        }
    };

    const clear = () => {
        setIds([]);
        setItems([]);
    };

    return (
        <CompareContext.Provider value={{ ids, items, add, remove, toggle, clear, open, setOpen }}>
            {children}
        </CompareContext.Provider>
    );
};

export const useCompare = () => {
    const ctx = useContext(CompareContext);
    if (!ctx) throw new Error('useCompare must be used within CompareProvider');
    return ctx;
};