/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          bg: '#0A0C10',
          surface: '#11141D',
          card: '#161A26',
          cardHover: '#1E2333',
          border: '#23293D',
          borderSubtle: '#1C2130',
          text: '#F8FAFC',
          muted: '#94A3B8',
          emerald: '#10B981',
          emeraldHover: '#059669',
          amber: '#F59E0B',
          blue: '#3B82F6',
          purple: '#8B5CF6'
        },
        bento: {
          bg: '#0A0C10',
          bgWarm: '#11141D',
          card: '#161A26',
          border: '#23293D',
          text: '#F8FAFC',
          muted: '#94A3B8',
          sage: '#1B241E',
          sageDark: '#10B981',
          peach: '#261D18',
          mint: '#13261C'
        }
      },
      borderRadius: {
        '2.5xl': '20px',
        '3xl': '24px',
        '3.5xl': '28px',
        '4xl': '32px',
        '5xl': '40px',
      },
      boxShadow: {
        'pro': '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        'pro-hover': '0 12px 40px 0 rgba(0, 0, 0, 0.65)',
        'glow-emerald': '0 0 20px -2px rgba(16, 185, 129, 0.35)',
        'glow-amber': '0 0 20px -2px rgba(245, 158, 11, 0.35)',
        'glow-blue': '0 0 20px -2px rgba(59, 130, 246, 0.35)',
      }
    },
  },
  plugins: [],
}
