import localFont from 'next/font/local';

const inter = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--font-body',
  display: 'swap',
  weight: '100 900',
});
const display = localFont({
  src: '../../node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-latin-wght-normal.woff2',
  variable: '--font-condensed',
  // Secondary display face. Most scores use the dedicated numeric font.
  preload: false,
  display: 'swap',
  weight: '100 900',
});
const headline = localFont({
  src: '../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
  variable: '--font-headline',
  display: 'swap',
  weight: '800',
  style: 'italic',
});

export const fontVariables = `${inter.variable} ${display.variable} ${headline.variable}`;
