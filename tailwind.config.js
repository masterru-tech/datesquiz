/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Russo One"', 'Montserrat', 'system-ui', 'sans-serif'],
        body: ['Montserrat', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: '#071b2f',
        emerald: '#0d4f45',
        gold: '#f4c35b',
        frost: '#e8f5ff',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.45', transform: 'scale(0.9)' },
          '50%': { opacity: '1', transform: 'scale(1.15)' },
        },
        floatUp: {
          '0%': { opacity: '0', transform: 'translateY(18px) scale(0.85)' },
          '18%': { opacity: '1', transform: 'translateY(0) scale(1.06)' },
          '80%': { opacity: '1', transform: 'translateY(-26px) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(-48px) scale(0.95)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.9) translateY(10px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-8px) rotate(-2deg)' },
          '40%': { transform: 'translateX(8px) rotate(2deg)' },
          '60%': { transform: 'translateX(-5px)' },
          '80%': { transform: 'translateX(5px)' },
        },
        speak: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '25%': { transform: 'translateY(-3px) rotate(-1.5deg)' },
          '50%': { transform: 'translateY(2px) rotate(1.5deg)' },
          '75%': { transform: 'translateY(-2px) rotate(-1deg)' },
        },
        whoosh: {
          '0%': { opacity: '0', transform: 'translateX(-120px) rotate(-12deg) scale(0.7)' },
          '50%': { opacity: '1', transform: 'translateX(0) rotate(0deg) scale(1.1)' },
          '100%': { opacity: '0', transform: 'translateX(120px) rotate(12deg) scale(0.7)' },
        },
        firework: {
          '0%': { opacity: '0', transform: 'scale(0.2)' },
          '30%': { opacity: '1', transform: 'scale(1.1)' },
          '100%': { opacity: '0', transform: 'scale(1.9)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(244,195,91,0.45), 0 0 30px rgba(244,195,91,0.2)' },
          '50%': { boxShadow: '0 0 22px rgba(244,195,91,0.85), 0 0 50px rgba(244,195,91,0.4)' },
        },
      },
      animation: {
        twinkle: 'twinkle 2.2s ease-in-out infinite',
        floatUp: 'floatUp 1.6s ease-out forwards',
        popIn: 'popIn 0.3s ease-out both',
        shake: 'shake 0.5s ease-in-out',
        speak: 'speak 0.45s ease-in-out infinite',
        whoosh: 'whoosh 1.1s ease-in-out',
        firework: 'firework 1.3s ease-out forwards',
        glowPulse: 'glowPulse 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
