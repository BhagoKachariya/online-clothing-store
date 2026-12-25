export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-sans, Assistant)', 'system-ui', 'sans-serif'], serif: ['var(--font-serif, "Cormorant Garamond")', 'Georgia', 'serif'] },
      colors: {
        ink: '#121212',
        cream: { 50: '#fbf7f0', DEFAULT: '#f5ede0', 200: '#efe3cf', 300: '#e3d3ba' },
        gold: '#a8802f',
        sale: '#c8102e',
      },
    },
  },
  plugins: [],
}
