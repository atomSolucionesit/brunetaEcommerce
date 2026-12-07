import type { Config } from 'tailwindcss';

// Tokens de diseño de Brunetta (ver CLAUDE.md y referencia/prototipo.html).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF8F3', // papel: fondo general
        cream: '#F4E8DA', // crema
        sand: '#E8D6C0', // arena
        ink: '#553923', // marrón: texto y botones
        ink2: '#7D6553', // marrón 2: texto secundario
        line: '#E6D9C8', // línea
        sage: '#6E7D57', // salvia
        sageD: '#55633F', // salvia oscuro
        field: '#D9C8B4', // borde de campos de formulario
      },
      fontFamily: {
        display: ['"Libre Caslon Display"', 'Georgia', 'serif'],
        sans: ['"Albert Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        btn: '3px',
        card: '4px',
      },
      spacing: {
        gutter: 'max(5vw, 16px)',
      },
      maxWidth: {
        wrap: '1280px',
      },
      screens: {
        nav: '900px', // a partir de acá se ve la navegación completa del header
      },
    },
  },
  plugins: [],
} satisfies Config;
