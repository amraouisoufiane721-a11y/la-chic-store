/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1A1A1C',
          deep: '#0E0E10',
          soft: '#2A2A2E',
          muted: '#55555C',
        },
        ivory: {
          DEFAULT: '#FAF7F1',
          dark: '#F1ECE2',
        },
        beige: {
          light: '#EFE9DD',
          DEFAULT: '#E4DCCB',
          dark: '#D4CBB8',
        },
        gold: {
          light: '#E5D3A8',
          DEFAULT: '#C9A96A',
          dark: '#A98A4E',
        },
        success: '#3E7C4F',
        error: '#B4453A',
        warning: '#C98E3E',
      },
      fontFamily: {
        display: ['Archivo', 'system-ui', 'sans-serif'],
        serif: ['Marcellus', 'Georgia', 'serif'],
        body: ['Outfit', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.25em',
        ultra: '0.4em',
      },
      aspectRatio: {
        product: '3/4',
      },
    },
  },
  plugins: [],
};
