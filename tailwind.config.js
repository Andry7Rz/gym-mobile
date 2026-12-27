/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Tema Claro (Principal)
        background: '#EEF4FF',
        card: '#FFFFFF',
        border: '#D3E1FB',
        primary: '#0F172A',
        secondary: '#5A6B88',
        accent: '#2563EB',
        // Tema Oscuro
        'dark-background': '#0A1224',
        'dark-card': '#111C36',
        'dark-border': '#1F2F52',
        'dark-primary': '#F1F5FF',
        'dark-secondary': '#93A4C3',
        'dark-accent': '#3B82F6',
        // Estados compartidos
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
      },
      borderRadius: {
        md: '8px',
        lg: '12px',
      },
    },
  },
  plugins: [],
};
