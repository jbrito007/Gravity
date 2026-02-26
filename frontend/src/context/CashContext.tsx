import React, { createContext, useState, useContext, useEffect } from 'react';
import { message } from 'antd';
import api from '../services/api';

interface CashSession {
    id: string;
    status: 'OPEN' | 'CLOSED';
    openedAt: string;
}

interface CashContextType {
    session: CashSession | null;
    loading: boolean;
    refreshSession: () => Promise<void>;
    openSession: (amount: number) => Promise<void>;
    closeSession: (amount: number) => Promise<void>;
}

const CashContext = createContext<CashContextType | undefined>(undefined);

export const CashProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<CashSession | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshSession = async () => {
        try {
            const res = await api.get('/cash/current');
            setSession(res.data || null);
        } catch (error) {
            // If 404 or empty, just set null
            setSession(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshSession();
    }, []);

    const openSession = async (amount: number) => {
        try {
            await api.post('/cash/open', { startingAmount: amount });
            message.success('Caja abierta exitosamente');
            await refreshSession();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al abrir la caja');
            throw error;
        }
    };

    const closeSession = async (amount: number) => {
        try {
            await api.post('/cash/close', { closingAmount: amount });
            message.success('Caja cerrada exitosamente');
            setSession(null);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al cerrar la caja');
            throw error;
        }
    };

    return (
        <CashContext.Provider value={{ session, loading, refreshSession, openSession, closeSession }}>
            {children}
        </CashContext.Provider>
    );
};

export const useCash = () => {
    const context = useContext(CashContext);
    if (context === undefined) {
        throw new Error('useCash must be used within a CashProvider');
    }
    return context;
};
