import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';


interface User {
    userId: string;
    username: string;
    roles: string[];
    permissions: string[];
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (token: string) => void;
    logout: () => void;
    hasPermission: (permission: string) => boolean;
    hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchUser = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const res = await api.get('/users/profile');
            setUser(res.data);
        } catch (error) {
            console.error('Failed to fetch user profile', error);
            localStorage.removeItem('token');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    const login = (token: string) => {
        localStorage.setItem('token', token);
        setLoading(true); // Trigger loading state while fetching profile
        fetchUser();
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };

    const hasPermission = (permission: string) => {
        if (!user) return false;
        // Admin has all permissions usually, but let's check explicit list
        // Or if 'Admin' role implies all? The backend assigns all perms to Admin role.
        // So checking permissions list is sufficient.
        return user.permissions.includes(permission);
    };

    const hasRole = (role: string) => {
        if (!user) return false;
        return user.roles.includes(role);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, hasPermission, hasRole }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
