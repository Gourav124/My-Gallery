import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  colors: {
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    primary: string;
    primaryGradient: string[];
    secondary: string;
    accent: string;
    success: string;
    error: string;
    overlay: string;
    cardBackground: string;
  };
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem('theme', newTheme);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  const colors = theme === 'light'
    ? {
        background: '#F0F4F8',
        surface: '#FFFFFF',
        text: '#1A202C',
        textSecondary: '#718096',
        border: '#E2E8F0',
        primary: '#FF6B6B',
        primaryGradient: ['#FF6B6B', '#FF8E53'],
        secondary: '#4ECDC4',
        accent: '#FFE66D',
        success: '#51CF66',
        error: '#FF6B6B',
        overlay: 'rgba(0, 0, 0, 0.5)',
        cardBackground: '#FFFFFF',
      }
    : {
        background: '#0F172A',
        surface: '#1E293B',
        text: '#F1F5F9',
        textSecondary: '#94A3B8',
        border: '#334155',
        primary: '#FF6B6B',
        primaryGradient: ['#FF6B6B', '#FF8E53'],
        secondary: '#4ECDC4',
        accent: '#FFE66D',
        success: '#51CF66',
        error: '#FF6B6B',
        overlay: 'rgba(0, 0, 0, 0.7)',
        cardBackground: '#1E293B',
      };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};