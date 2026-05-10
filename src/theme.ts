import { alpha, createTheme } from '@mui/material/styles'

const baseSurface = alpha('#0f172a', 0.72)
const borderColor = alpha('#e2e8f0', 0.12)

export const plannerTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#60a5fa',
      light: '#93c5fd',
      dark: '#2563eb',
    },
    secondary: {
      main: '#a78bfa',
    },
    success: {
      main: '#34d399',
    },
    info: {
      main: '#22d3ee',
    },
    warning: {
      main: '#fbbf24',
    },
    error: {
      main: '#fb7185',
    },
    background: {
      default: '#020617',
      paper: baseSurface,
    },
    text: {
      primary: '#f8fafc',
      secondary: '#cbd5e1',
    },
    divider: borderColor,
  },
  shape: {
    borderRadius: 20,
  },
  typography: {
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    h1: {
      fontWeight: 800,
      letterSpacing: '-0.04em',
    },
    h2: {
      fontWeight: 800,
      letterSpacing: '-0.04em',
    },
    h3: {
      fontWeight: 800,
      letterSpacing: '-0.03em',
    },
    h4: {
      fontWeight: 750,
      letterSpacing: '-0.03em',
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h6: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    overline: {
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background:
            'radial-gradient(circle at top left, rgba(59,130,246,0.22), transparent 28%), radial-gradient(circle at top right, rgba(167,139,250,0.18), transparent 22%), linear-gradient(180deg, #020617 0%, #09111f 45%, #020617 100%)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `1px solid ${borderColor}`,
          boxShadow: '0 20px 70px rgba(2, 6, 23, 0.32)',
          backdropFilter: 'blur(18px)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          backgroundColor: alpha('#0f172a', 0.45),
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: alpha('#93c5fd', 0.5),
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderWidth: 1,
            borderColor: '#60a5fa',
          },
        },
        notchedOutline: {
          borderColor: alpha('#e2e8f0', 0.16),
        },
        input: {
          paddingTop: 15,
          paddingBottom: 15,
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: '#cbd5e1',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottomColor: alpha('#e2e8f0', 0.08),
        },
        head: {
          fontWeight: 700,
          color: '#f8fafc',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          textTransform: 'none',
          fontWeight: 700,
          paddingInline: 18,
          boxShadow: 'none',
        },
        contained: {
          background:
            'linear-gradient(135deg, rgba(96,165,250,1), rgba(167,139,250,1))',
          color: '#020617',
        },
        outlined: {
          borderColor: alpha('#e2e8f0', 0.18),
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 600,
          backgroundColor: alpha('#0f172a', 0.56),
          border: `1px solid ${alpha('#e2e8f0', 0.12)}`,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          backgroundColor: alpha('#e2e8f0', 0.08),
        },
        bar: {
          borderRadius: 999,
          backgroundImage:
            'linear-gradient(90deg, rgba(96,165,250,1), rgba(167,139,250,1))',
        },
      },
    },
  },
})
