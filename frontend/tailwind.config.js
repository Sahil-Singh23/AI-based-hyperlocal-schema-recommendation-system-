/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,jsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', '"Inter"', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        am: {
          ink: '#1a1614',
          surface: '#1f1b19',
          elevated: '#26211e',
          cream: '#faf8f3',
          paper: '#f4f1ea',
          warmwhite: '#fafbf7',
          muted: '#989693',
          subink: '#66635f',
          accent: '#d77435',
          accentHover: '#c46427',
          border: '#e5dfd3',
        },
        primary: {
          50: '#fdf4ee',
          100: '#fae5d5',
          500: '#d77435',
          600: '#c46427',
          700: '#a5501d',
          900: '#1a1614',
        }
      }
    },
  },
  plugins: [],
}
