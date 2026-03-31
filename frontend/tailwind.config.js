/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cyber: {
          cyan:   '#00d4ff',
          green:  '#00ff88',
          red:    '#ff3d5a',
          yellow: '#fbbf24',
          bg:     '#060b14',
          bg2:    '#0b1220',
          bg3:    '#0f1929',
          border: '#1a2d4a',
        },
      },
    },
  },
  plugins: [],
}
