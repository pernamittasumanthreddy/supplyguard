/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sg: {
          bg: '#101916',
          surfaceDark: '#19241F',
          workspace: '#F3F2EC',
          white: '#FFFFFF',
          forest: '#244A3B',
          olive: '#89967A',
          amber: '#E6A34A',
          red: '#D65C54',
          ink: '#252B27',
          muted: '#8A928C',
          borderDark: '#26342E',
          borderLight: '#DCDAD0',
        },
      },
      fontFamily: {
        display: ['Manrope', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
