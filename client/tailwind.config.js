/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        xs: '380px',
      },
      colors: {
        indigoVault: '#1F2A5C',
        goldVault: '#C8A24A',
        ivoryVault: '#FBF8F1',
        creamCard: '#FFFDF8',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Noto Sans"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        vault: '0 8px 28px -6px rgba(31, 42, 92, 0.12)',
      },
    },
  },
  plugins: [],
};
