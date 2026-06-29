const kineticPreset = {
  theme: {
    extend: {
      colors: {
        'kt-bg': 'var(--kt-bg)',
        'kt-surface': 'var(--kt-surface)',
        'kt-surface-dim': 'var(--kt-surface-dim)',
        'kt-surface-bright': 'var(--kt-surface-bright)',
        'kt-surface-low': 'var(--kt-surface-container-low)',
        'kt-surface-mid': 'var(--kt-surface-container)',
        'kt-surface-high': 'var(--kt-surface-container-high)',
        'kt-surface-highest': 'var(--kt-surface-container-highest)',
        'kt-on-surface': 'var(--kt-on-surface)',
        'kt-on-surface-variant': 'var(--kt-on-surface-variant)',
        'kt-primary': 'var(--kt-primary)',
        'kt-on-primary': 'var(--kt-on-primary)',
        'kt-secondary': 'var(--kt-secondary)',
        'kt-on-secondary': 'var(--kt-on-secondary)',
        'kt-tertiary': 'var(--kt-tertiary)',
        'kt-error': 'var(--kt-error)',
        'kt-success': 'var(--kt-success)',
        'kt-warning': 'var(--kt-warning)',
        'kt-data-blue': 'var(--kt-data-blue)',
        'kt-data-purple': 'var(--kt-data-purple)',
      },
      fontFamily: {
        'kt-display': ['Montserrat', 'system-ui', 'sans-serif'],
        'kt-body': ['Inter', 'system-ui', 'sans-serif'],
        'kt-mono': ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'kt-display': ['48px', { lineHeight: '56px', fontWeight: '800' }],
        'kt-headline': ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'kt-title': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'kt-body': ['16px', { lineHeight: '24px', fontWeight: '400' }],
        'kt-label': ['12px', { lineHeight: '16px', fontWeight: '600', letterSpacing: '0.1em' }],
        'kt-caption': ['11px', { lineHeight: '16px', fontWeight: '400' }],
      },
      borderRadius: {
        'kt-sm': 'var(--kt-radius-sm)',
        'kt-md': 'var(--kt-radius-md)',
        'kt-lg': 'var(--kt-radius-lg)',
        'kt-full': 'var(--kt-radius-full)',
      },
      spacing: {
        'kt-xs': 'var(--kt-spacing-xs)',
        'kt-sm': 'var(--kt-spacing-sm)',
        'kt-md': 'var(--kt-spacing-md)',
        'kt-lg': 'var(--kt-spacing-lg)',
        'kt-xl': 'var(--kt-spacing-xl)',
      },
    },
  },
};

export default kineticPreset;
