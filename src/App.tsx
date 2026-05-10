import './App.css'
import { Box, Stack, Typography } from '@mui/material'
import NetworkPlanner from './NetworkPlanner'

function App() {
  return (
    <main className="app-shell">
      <section className="app-hero">
        <Box className="hero-copy-block">
          <p className="eyebrow">WISP AI Planner · React</p>
          <h1>Planifie ton architecture réseau et ton budget avec une vraie vue dashboard</h1>
          <p className="hero-copy">
            On estime automatiquement la combinaison backhaul, abonnements,
            core, paires PTP depuis la centrale et AP, puis on calcule le
            budget initial et mensuel.
          </p>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap className="hero-highlights">
            <Box className="hero-pill">Backhaul intelligent</Box>
            <Box className="hero-pill">Topologie WISP</Box>
            <Box className="hero-pill">Budget année 1</Box>
          </Stack>
        </Box>

        <Box className="hero-preview">
          <Box className="hero-preview-top">
            <Typography variant="overline" color="text.secondary">
              Vue rapide
            </Typography>
            <Typography variant="h5">Architecture optimisée</Typography>
            <Typography variant="body2" color="text.secondary">
              Une interface plus lisible, plus dense, et pensée comme un vrai
              cockpit de planification.
            </Typography>
          </Box>
          <Stack spacing={1.5}>
            <Box className="preview-stat">
              <span>Budget</span>
              <strong>Matériel + abonnement</strong>
            </Box>
            <Box className="preview-stat">
              <span>Contrôles</span>
              <strong>AP, PTP, core, backhaul</strong>
            </Box>
            <Box className="preview-stat">
              <span>Validation</span>
              <strong>Distance, ports, capacité</strong>
            </Box>
          </Stack>
        </Box>
      </section>

      <NetworkPlanner />
    </main>
  )
}

export default App
