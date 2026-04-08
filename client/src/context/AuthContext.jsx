import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('neuroadapt_token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            loadUser();
        } else {
            setLoading(false);
        }
    }, []);

    // whenever the authenticated user object changes we clear any
    // student-specific local storage keys so a new account doesn't
    // inherit the previous learner's ADHD dashboard state. this also
    // helps when a teacher switches between viewing different
    // students.
    useEffect(() => {
        if (user) {
            // remove anything stored under the adhd prefix AND tasks
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith('neuroadapt_adhd_') || k === 'tasks') {
                    localStorage.removeItem(k);
                }
            });
        }
    }, [user]);

    const loadUser = async () => {
        try {
            const res = await api.get('/auth/me');
            setUser(res.data.user);
        } catch (err) {
            localStorage.removeItem('neuroadapt_token');
            setToken(null);
        } finally {
            setLoading(false);
        }
    };

    const clearAdhdLS = () => {
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('neuroadapt_adhd_') || k === 'tasks') {
                localStorage.removeItem(k);
            }
        });
    };

    const login = async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('neuroadapt_token', res.data.token);
        setToken(res.data.token);
        // remove any leftover ADHD dashboard data from previous account
        clearAdhdLS();
        setUser(res.data.user);
        return res.data.user;
    };

    const register = async (name, email, password, role, cognitiveProfile) => {
        const payload = { name, email, password, role };
        if (cognitiveProfile) payload.cognitiveProfile = cognitiveProfile;
        const res = await api.post('/auth/register', payload);
        localStorage.setItem('neuroadapt_token', res.data.token);
        setToken(res.data.token);
        // ensure clean slate for newly-created account
        clearAdhdLS();
        setUser(res.data.user);
        return res.data.user;
    };

    const logout = () => {
        localStorage.removeItem('neuroadapt_token');
        // also wipe any of the per-student dashboard state
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('neuroadapt_adhd_') || k === 'tasks') {
                localStorage.removeItem(k);
            }
        });
        setToken(null);
        setUser(null);
        // Force navigate to the change role dashboard
        window.location.href = '/get-started';
    };

    const updateUser = (updates) => {
        setUser(prev => ({ ...prev, ...updates }));
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};
