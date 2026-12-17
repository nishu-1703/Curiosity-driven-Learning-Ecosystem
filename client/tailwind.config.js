/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        explorer: ['Fredoka', 'Plus Jakarta Sans', 'sans-serif'],
        studio: ['Inter', 'Plus Jakarta Sans', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace']
      },
      colors: {
        ink: {
          50: '#f5f4f2',
          100: '#e9e7e3',
          200: '#d8d5d0',
          400: '#8b8986',
          500: '#696762',
          700: '#37363c',
          800: '#27262f',
          900: '#1e1d26'
        },
        brand: {
          50: '#f1efff',
          100: '#e3dfff',
          200: '#c9c0ff',
          300: '#a89aff',
          400: '#8873fa',
          500: '#7059ec',
          600: '#5e49d6',
          700: '#4c3bb6',
          800: '#3e3192'
        },
        sunrise: {
          100: '#fff1d2',
          300: '#ffd17c',
          400: '#ffbb58',
          500: '#f69a3c'
        },
        calm: {
          100: '#dff5ee',
          300: '#8ed9c4',
          500: '#339e8b'
        },
        surface: {
          50: '#fcfbf9',
          100: '#f8f6f1'
        }
      },
      boxShadow: {
        soft: '0 12px 30px rgba(63, 54, 100, 0.12)',
        card: '0 16px 48px rgba(43, 39, 68, 0.07)',
        lift: '0 22px 52px rgba(74, 59, 173, 0.2)'
      },
      borderRadius: {
        '4xl': '2rem'
      },
      backgroundImage: {
        'hero-mesh': 'radial-gradient(at 15% 20%, rgba(255, 215, 142, .35) 0, transparent 46%), radial-gradient(at 86% 16%, rgba(170, 159, 255, .25) 0, transparent 40%), linear-gradient(135deg, #fcfbf8 0%, #f7f4ff 52%, #f8f6f1 100%)'
      }
    }
  },
  plugins: []
};
