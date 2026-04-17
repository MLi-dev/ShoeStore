import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#dde6ff',
          200: '#c3d0ff',
          300: '#9db0ff',
          400: '#7485fe',
          500: '#4f57f8',
          600: '#3d39ee',
          700: '#332cd3',
          800: '#2b27aa',
          900: '#292786',
          950: '#19154f',
        },
      },
    },
  },
  plugins: [],
}

export default config
