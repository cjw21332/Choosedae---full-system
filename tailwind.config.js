/** @type {import('tailwindcss').Config} */
// Palette taken from the shop's own chalkboard menu: ink board, mint headers, hot-pink tags.
const mint = { 50: '#ECF8F1', 100: '#D2F0DF', 200: '#A6E1C0', 300: '#6FD09D', 400: '#3FBE7C', 500: '#25A563', 600: '#1C8A52', 700: '#176E42', 800: '#135636', 900: '#0F432B' };
const berry = { 50: '#FDF0F5', 100: '#FAD9E6', 200: '#F5B3CD', 300: '#EE86AE', 400: '#E6618F', 500: '#D94478', 600: '#BC2F61', 700: '#98254E', 800: '#741D3C', 900: '#56162D' };

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#1D1B18', soft: '#4A463F', muted: '#7A746A' },
        cream: { DEFAULT: '#FAF5EC', deep: '#F2EADC' },
        paper: '#FFFDF8',
        line: '#E7DFD1',
        mint,
        berry,
        // Legacy names kept so older class names render in the new palette.
        pastelBlue: mint[600],
        pastelPink: berry[500],
        accent: berry[500],
        primary: mint,
        secondary: berry,
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 rgba(29,27,24,0.04), 0 1px 2px rgba(29,27,24,0.06)',
        lift: '0 2px 0 #1D1B18',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
    },
  },
  plugins: [],
};
