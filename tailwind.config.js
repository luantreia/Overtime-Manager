const formsPlugin = require('@tailwindcss/forms');
const typographyPlugin = require('@tailwindcss/typography');
const overtimeKit = require('overtime-kit/tailwind-preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [overtimeKit],
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './public/index.html',
    // El `content` del preset no se hereda: Tailwind reemplaza esta clave, no la fusiona. Sin
    // expandirlo acá, las clases que sólo existen dentro del kit no se generan y sus
    // componentes salen sin estilo, sin ningún error que lo avise.
    ...overtimeKit.content,
  ],
  theme: {
    extend: {
      // `brand` viene del preset del kit (fuente única); no redefinirla acá o pisa la del kit.
      fontFamily: {
        sans: ['"Inter var"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 25px -15px rgba(15, 23, 42, 0.35)',
      },
    },
    screens: { xs: '440px', sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px' }
  },
  plugins: [formsPlugin, typographyPlugin],
};
