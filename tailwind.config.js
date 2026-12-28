/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Tema Claro (Principal — Obsidiana & Naranja)
        background: '#F6F5F2',
        card: '#FFFFFF',
        border: '#E7E5E0',
        primary: '#141413',
        secondary: '#6B6963',
        accent: '#EA580C',
        // Tema Oscuro (Obsidiana profunda & Naranja vibrante)
        'dark-background': '#0A1224',
        'dark-card': '#111C36',
        'dark-border': '#1F2F52',
        'dark-primary': '#F4F6FB',
        'dark-secondary': '#94A3C0',
        'dark-accent': '#F97316',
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
