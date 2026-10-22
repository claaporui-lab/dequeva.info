/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  safelist: ['bg-brand-orange', 'bg-brand-pink', 'bg-brand-blue', 'bg-brand-purple', 'bg-brand-lavender', 'bg-brand-cream', 'bg-brand-light'],
  theme: {
    extend: {
      colors: {
        brand: { cream: '#FFF8E1', orange: '#FFA545', pink: '#EB6593', blue: '#69A6F0', purple: '#A56FE8', lavender: '#F0EBF5', light: '#FDB95C', ink: '#222222' },
      },
      fontFamily: { sans: ['Poppins', 'sans-serif'] },
      boxShadow: { soft: '0 16px 40px rgba(34, 34, 34, .09)', card: '0 10px 24px rgba(34, 34, 34, .08)' },
      borderRadius: { '4xl': '32px' },
    },
  },
  plugins: [],
};
