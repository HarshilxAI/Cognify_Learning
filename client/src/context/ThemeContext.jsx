import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const ThemeContext = createContext(null);

const interestToTheme = {
    'Space': 'space',
    'Sports': 'sports',
    'Nature': 'nature',
};

export function ThemeProvider({ children }) {
    const { user } = useAuth();
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('neuroadapt_darkmode');
        return saved === 'true';
    });

    const toggleDarkMode = () => {
        setDarkMode(prev => {
            const next = !prev;
            localStorage.setItem('neuroadapt_darkmode', String(next));
            return next;
        });
    };

    // Apply dark/light mode
    useEffect(() => {
        if (darkMode) {
            document.documentElement.setAttribute('data-mode', 'dark');
        } else {
            document.documentElement.removeAttribute('data-mode');
        }
    }, [darkMode]);

    // Apply cognitive profile / interest theme
    useEffect(() => {
        if (!user) {
            document.documentElement.removeAttribute('data-theme');
            document.documentElement.removeAttribute('data-profile');
            return;
        }

        if (user.cognitiveProfile && user.cognitiveProfile !== 'Typical') {
            document.documentElement.setAttribute('data-profile', user.cognitiveProfile);
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.removeAttribute('data-profile');
            const primaryInterest = user.interests?.[0];
            const theme = interestToTheme[primaryInterest] || '';
            if (theme) {
                document.documentElement.setAttribute('data-theme', theme);
            } else {
                document.documentElement.removeAttribute('data-theme');
            }
        }
    }, [user?.interests, user?.cognitiveProfile]);

    return (
        <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
            {children}
        </ThemeContext.Provider>
    );
}

export const useTheme = () => useContext(ThemeContext);
