/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Tema Claro (Principal)
        background: '#F8FAFC',
        card: '#FFFFFF',
        border: '#E2E8F0',
        primary: '#0F172A',
        secondary: '#64748B',
        accent: '#2563EB',
        // Tema Oscuro
        'dark-background': '#0A0C10',
        'dark-card': '#131720',
        'dark-border': '#222836',
        'dark-primary': '#F8FAFC',
        'dark-secondary': '#94A3B8',
        'dark-accent': '#22C55E',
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
