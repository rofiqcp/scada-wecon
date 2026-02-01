/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary SCADA Colors (from V-NET2.0)
        'scada-primary': '#10C5BD',
        'scada-primary-light': '#33D4CD',
        'scada-primary-dark': '#0EA69F',
        
        // Sidebar Colors
        'scada-sidebar': '#1B2023',
        'scada-sidebar-hover': '#263238',
        'scada-sidebar-active': '#10C5BD',
        
        // Status Colors
        'scada-success': '#67C23A',
        'scada-warning': '#E6A23C',
        'scada-danger': '#F56C6C',
        'scada-info': '#409EFF',
        
        // Alarm Colors
        'scada-alarm-high': '#F56C6C',
        'scada-alarm-medium': '#E6A23C',
        'scada-alarm-low': '#409EFF',
        
        // Background Colors
        'scada-bg': '#F5F7FA',
        'scada-bg-card': '#FFFFFF',
        'scada-bg-hover': '#F5F7FA',
        
        // Text Colors
        'scada-text-primary': '#303133',
        'scada-text-regular': '#606266',
        'scada-text-secondary': '#909399',
        'scada-text-placeholder': '#C0C4CC',
        
        // Border Colors
        'scada-border': '#EBEEF5',
        'scada-border-light': '#F2F6FC',
        'scada-border-dark': '#DCDFE6',
        
        // Device Status Colors
        'device-online': '#67C23A',
        'device-offline': '#909399',
        'device-alarm': '#F56C6C',
        'device-warning': '#E6A23C',
      },
      fontFamily: {
        'scada': ['Avenir', 'Helvetica Neue', 'Arial', 'Helvetica', 'sans-serif'],
      },
      fontSize: {
        'scada-xs': ['12px', '16px'],
        'scada-sm': ['13px', '18px'],
        'scada-base': ['14px', '20px'],
        'scada-lg': ['16px', '24px'],
        'scada-xl': ['18px', '26px'],
        'scada-2xl': ['20px', '28px'],
        'scada-3xl': ['24px', '32px'],
        'scada-number': ['32px', '40px'],
        'scada-big-number': ['48px', '56px'],
      },
      spacing: {
        'sidebar': '220px',
        'sidebar-collapsed': '64px',
        'header': '51px',
        'card-gap': '16px',
      },
      boxShadow: {
        'scada-card': '0 2px 12px 0 rgba(0, 0, 0, 0.1)',
        'scada-popup': '0 2px 12px rgba(0, 0, 0, 0.12)',
        'scada-panel': '0 0 15px rgba(0, 0, 0, 0.05)',
        'scada-hover': '0 4px 20px rgba(0, 0, 0, 0.12)',
      },
      borderRadius: {
        'scada': '4px',
        'scada-lg': '8px',
      },
      animation: {
        'pulse-alarm': 'pulseAlarm 1s ease-in-out infinite',
        'blink-alarm': 'blinkAlarm 0.5s ease-in-out infinite',
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        pulseAlarm: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.05)' },
        },
        blinkAlarm: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
