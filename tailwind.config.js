/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6EF',
        beige: '#EFE6D8',
        sand: '#E3D5BF',
        coffee: {
          50: '#F7F1EA',
          100: '#EADCCB',
          300: '#B58B63',
          500: '#8A5A36',
          600: '#6F4528',
          700: '#5A371F',
          900: '#2E1C10',
        },
        charcoal: '#2B2623',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(46, 28, 16, 0.08)',
        card: '0 18px 40px rgba(46, 28, 16, 0.25)',
      },
    },
  },
  plugins: [],
}
