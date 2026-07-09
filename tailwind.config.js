/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: '#161225',
        nightcard: '#1F1A33',
        gold: '#F2A83B',
        growth: '#2FA88B',
        alert: '#E2574C',
        parchment: '#F4EFE3',
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
