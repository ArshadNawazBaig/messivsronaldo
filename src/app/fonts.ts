import localFont from 'next/font/local';

const inter = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--font-inter',
  display: 'swap',
  weight: '100 900',
});
const display = localFont({
  src: '../../node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-latin-wght-normal.woff2',
  variable: '--font-display',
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
const score = localFont({
  src: '../../node_modules/@fontsource-variable/exo-2/files/exo-2-latin-wght-normal.woff2',
  variable: '--font-score',
  display: 'swap',
  weight: '100 900',
  preload: false,
});

export const fontVariables = `${inter.variable} ${display.variable} ${headline.variable} ${score.variable}`;
