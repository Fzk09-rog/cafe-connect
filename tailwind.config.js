/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F8FD',
        mist: '#E8ECF8',
        frost: '#D9DFF1',
        ink: '#1C2650',
        navy: {
          50: '#EFF2FB',
          100: '#DCE2F5',
          300: '#8A97CE',
          500: '#34479C',
          600: '#14246B',
          700: '#0D1B55',
          900: '#0A1440',
        },
        gold: {
          DEFAULT: '#E3A92B',
          soft: '#F4D58A',
          deep: '#B8860B',
        },
        crimson: '#C41E3A',
        blush: '#FBDDE0',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(13, 27, 85, 0.08)',
        card: '0 18px 40px rgba(10, 20, 64, 0.35)',
      },
    },
  },
  plugins: [],
}
