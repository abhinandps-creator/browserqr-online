/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#101828',
        muted: '#667085',
        line: '#e4e7ec',
        paper: '#f8fafc',
        brand: '#635bff',
      },
      fontFamily: { sans: ['InterVariable', 'Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 18px 48px rgba(16,24,40,.08)' },
    },
  },
  plugins: [],
};
