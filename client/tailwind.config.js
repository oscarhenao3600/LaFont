/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sage: {
          50: '#f4f6f3',
          100: '#e6ebe4',
          200: '#ced7cb',
          300: '#aab9a6',
          400: '#849680',
          500: '#6d7969', // Official La Font Sage Green from logo.pdf
          600: '#566153',
          700: '#444d42',
          800: '#353c33',
          900: '#272c26',
          950: '#161a15',
        },
        cream: {
          50: '#fcfcf8',
          100: '#f7f7ee',
          200: '#f3f3e2', // Official La Font Warm Cream from logo.pdf
          300: '#e7e5ce',
          400: '#d5d1b2',
        },
        gold: {
          400: '#d4b885',
          500: '#b8965c',
          600: '#9a7a44',
        },
        ink: {
          DEFAULT: '#1c1f1b',
          muted: '#575d55',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 60px -15px rgba(28, 31, 27, 0.12)',
        soft: '0 10px 30px -10px rgba(28, 31, 27, 0.08)',
      },
    },
  },
  plugins: [],
};
