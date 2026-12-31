/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#F4F0E8',
          soft: '#F8F5EF',
          deep: '#EAE4D8',
          line: '#CDC5B7'
        },
        ink: {
          DEFAULT: '#141210',
          soft: '#2B2724',
          muted: '#5D564E',
          faint: '#8B8278'
        },
        burgundy: {
          DEFAULT: '#8E171B',
          hover: '#6F1014',
          deep: '#5A0C0F',
          bright: '#A91D22'
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      maxWidth: {
        editorial: '1240px'
      }
    }
  },
  plugins: []
};
