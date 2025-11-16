import React, { createContext, useContext, useEffect, useState } from 'react';

type CompareContextValue = {
    ids: number[];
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
    const [open, setOpen] = useState(false);

    useEffect(() => {
        localStorage.setItem('compareIds', JSON.stringify(ids));
    }, [ids]);

    const add = (id: number) => {
        setIds(prev => (prev.includes(id) ? prev : [...prev, id]));
    };
    const remove = (id: number) => setIds(prev => prev.filter(x => x !== id));
    const toggle = (id: number) => (ids.includes(id) ? remove(id) : add(id));
    const clear = () => setIds([]);

    return (
        <CompareContext.Provider value={{ ids, add, remove, toggle, clear, open, setOpen }}>
            {children}
        </CompareContext.Provider>
    );
};

export const useCompare = () => {
    const ctx = useContext(CompareContext);
    if (!ctx) throw new Error('useCompare must be used within CompareProvider');
    return ctx;
};
