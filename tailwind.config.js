/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Variables dinámicas inyectadas por NativeWind vars() según la paleta activa (5 temas × 2 modos)
        background: 'rgb(var(--color-background) / <alpha-value>)',
        card: 'rgb(var(--color-card) / <alpha-value>)',
        border: 'rgb(var(--color-border) / <alpha-value>)',
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        secondary: 'rgb(var(--color-secondary) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        'dark-background': 'rgb(var(--color-dark-background) / <alpha-value>)',
        'dark-card': 'rgb(var(--color-dark-card) / <alpha-value>)',
        'dark-border': 'rgb(var(--color-dark-border) / <alpha-value>)',
        'dark-primary': 'rgb(var(--color-dark-primary) / <alpha-value>)',
        'dark-secondary': 'rgb(var(--color-dark-secondary) / <alpha-value>)',
        'dark-accent': 'rgb(var(--color-dark-accent) / <alpha-value>)',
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
