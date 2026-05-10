import { useMemo, useState, type ChangeEvent } from 'react'
import Papa from 'papaparse'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid,
  LinearProgress,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import {
  buildDeploymentMap,
  parseHardwareRows,
  runRandomWalk,
  type Candidate,
  type HardwareCategory,
  type HardwareItem,
  type ObjectiveMode,
} from './wispPlanner'
import './App.css'

type PlannerState = {
  budget: number
  requiredCoverageKm2: number
  users: number
  avgMbpsPerUser: number
  objectiveMode: ObjectiveMode
  iterations: number
  overlapFactor: number
  apEdgeMarginMeters: number
  ptpDistancesInput: string
}

const defaultPlannerState: PlannerState = {
  budget: 20000,
  requiredCoverageKm2: 2,
  users: 2000,
  avgMbpsPerUser: 2,
  objectiveMode: 'budget',
  iterations: 700,
  overlapFactor: 1.15,
  apEdgeMarginMeters: 100,
  ptpDistancesInput: '5, 15, 40',
}

const csvHeaders = [
  'name',
  'category',
  'manufacturer',
  'model',
  'price',
  'monthly_cost',
  'throughput_mbps',
  'coverage_km2',
  'coverage_radius_km',
  'max_clients',
  'max_distance_km',
  'ports',
  'omni',
  'source',
]

function formatCurrency(value: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDecimal(value: number) {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 1,
  }).format(value)
}

function parsePositiveNumber(value: string, fallback: number) {
  const parsed = Number.parseFloat(value.replace(',', '.'))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

function parseDistanceList(value: string) {
  return value
    .split(/[\n,;]+/)
    .map((item) => Number.parseFloat(item.trim().replace(',', '.')))
    .filter((item) => Number.isFinite(item) && item > 0)
}

function getInventoryStats(items: HardwareItem[]) {
  const stats: Record<HardwareCategory, HardwareItem[]> = {
    BACKHAUL: [],
    CORE: [],
    PTP: [],
    AP: [],
  }
  items.forEach((item) => {
    stats[item.category].push(item)
  })
  return stats
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

async function readTextFile(url: string) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  return response.text()
}

function DownloadTemplateButton() {
  return (
    <Button
      variant="outlined"
      onClick={() =>
        downloadText(
          'wisp_hardware_template.csv',
          `${csvHeaders.join(',')}\nStarlink Standard,BACKHAUL,Starlink,Standard,500,75,250,0,,,1,false,source-url\nCCR2216,CORE,MikroTik,CCR2216,1800,0,15000,0,,,12,false,source-url\nAirFiber 5XHD,PTP,Ubiquiti,AirFiber 5XHD,1200,0,5000,0,,50,2,false,source-url\nhAP ax3,AP,MikroTik,hAP ax3,150,0,1000,0,0.08,100,5,true,source-url`,
        )
      }
    >
      Télécharger un template CSV
    </Button>
  )
}

function DemoCsvButton({ onLoaded }: { onLoaded: (csvText: string) => void }) {
  return (
    <Button
      variant="outlined"
      onClick={async () => {
        const csvText = await readTextFile('/wisp-demo-hardware.csv')
        onLoaded(csvText)
      }}
    >
      Charger CSV démo
    </Button>
  )
}

function MetricCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string
  value: string
  hint: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}) {
  return (
    <Card className={`metric-card metric-card-${tone}`} variant="outlined">
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h5">{value}</Typography>
          <Typography variant="body2" color="text.secondary">
            {hint}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  )
}

function ResultTable({ candidate }: { candidate: Candidate }) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Poste</TableCell>
            <TableCell align="right">Modèle</TableCell>
            <TableCell align="right">Qté</TableCell>
            <TableCell align="right">Coût unité</TableCell>
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Backhaul</TableCell>
            <TableCell align="right">{candidate.backhaul.model.name}</TableCell>
            <TableCell align="right">{formatNumber(candidate.backhaul.count)}</TableCell>
            <TableCell align="right">{formatCurrency(candidate.backhaul.model.price)}</TableCell>
            <TableCell align="right">
              {formatCurrency(candidate.backhaul.count * candidate.backhaul.model.price)}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Core</TableCell>
            <TableCell align="right">{candidate.core.model.name}</TableCell>
            <TableCell align="right">{formatNumber(candidate.core.count)}</TableCell>
            <TableCell align="right">{formatCurrency(candidate.core.model.price)}</TableCell>
            <TableCell align="right">
              {formatCurrency(candidate.core.count * candidate.core.model.price)}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>PTP</TableCell>
            <TableCell align="right">{candidate.ptp.model.name}</TableCell>
            <TableCell align="right">{formatNumber(candidate.ptp.count)} paires</TableCell>
            <TableCell align="right">{formatCurrency(candidate.ptp.model.price)}</TableCell>
            <TableCell align="right">
              {formatCurrency(candidate.ptp.count * candidate.ptp.model.price)}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>AP</TableCell>
            <TableCell align="right">{candidate.ap.model.name}</TableCell>
            <TableCell align="right">{formatNumber(candidate.ap.count)}</TableCell>
            <TableCell align="right">{formatCurrency(candidate.ap.model.price)}</TableCell>
            <TableCell align="right">{formatCurrency(candidate.ap.count * candidate.ap.model.price)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function ParetoChart({ candidates }: { candidates: Candidate[] }) {
  const width = 840
  const height = 380
  const padding = 44
  const points = candidates.slice(0, 80)
  if (points.length === 0) {
    return (
      <Box className="chart-empty">
        <Typography variant="body2" color="text.secondary">
          Le front de Pareto apparaîtra ici après import CSV.
        </Typography>
      </Box>
    )
  }

  const costs = points.map((candidate) => candidate.metrics.budgetYear1)
  const coverages = points.map((candidate) => candidate.metrics.coverageRatio)
  const minCost = Math.min(...costs)
  const maxCost = Math.max(...costs)
  const minCoverage = Math.min(...coverages)
  const maxCoverage = Math.max(...coverages)

  const scaleX = (value: number) =>
    padding + ((value - minCost) / Math.max(1, maxCost - minCost)) * (width - padding * 2)
  const scaleY = (value: number) =>
    height - padding - ((value - minCoverage) / Math.max(0.1, maxCoverage - minCoverage)) * (height - padding * 2)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="pareto-svg" role="img" aria-label="Pareto chart">
      <defs>
        <linearGradient id="paretoBg" x1="0" x2="1">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width={width} height={height} rx="22" fill="url(#paretoBg)" />
      <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(226,232,240,0.18)" />
      <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="rgba(226,232,240,0.18)" />
      {points.map((candidate) => {
        const x = scaleX(candidate.metrics.budgetYear1)
        const y = scaleY(candidate.metrics.coverageRatio)
        const radius = 4 + Math.min(7, candidate.metrics.throughputRatio * 2)
        const active = candidate.metrics.valid
        return (
          <circle
            key={`${candidate.score}-${candidate.metrics.budgetYear1}-${candidate.metrics.coverageRatio}`}
            cx={x}
            cy={y}
            r={radius}
            fill={active ? '#60a5fa' : '#64748b'}
            fillOpacity={active ? 0.92 : 0.4}
            stroke="#e2e8f0"
            strokeOpacity="0.18"
          >
            <title>
              {`${formatCurrency(candidate.metrics.budgetYear1)} · couverture ${formatDecimal(candidate.metrics.coverageRatio)}x · throughput ${formatDecimal(candidate.metrics.throughputRatio)}x`}
            </title>
          </circle>
        )
      })}
      <text x={padding} y={height - 14} fill="#cbd5e1" fontSize="12">
        Coût année 1
      </text>
      <text x={12} y={padding} fill="#cbd5e1" fontSize="12" transform={`rotate(-90 12 ${padding})`}>
        Ratio couverture
      </text>
    </svg>
  )
}

function DeploymentMap({
  candidate,
  distancesKm,
  overlapFactor,
  apEdgeMarginMeters,
}: {
  candidate: Candidate | null
  distancesKm: number[]
  overlapFactor: number
  apEdgeMarginMeters: number
}) {
  const map = buildDeploymentMap(distancesKm, candidate, overlapFactor, apEdgeMarginMeters)

  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} className="deployment-svg" role="img">
      <defs>
        <linearGradient id="gridFade" x1="0" x2="1">
          <stop offset="0%" stopColor="#334155" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="centralGlow">
          <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.15" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" rx="26" fill="rgba(2,6,23,0.35)" />
      {Array.from({ length: 9 }).map((_, index) => (
        <line
          key={`grid-x-${index}`}
          x1={80 + index * 90}
          y1={24}
          x2={80 + index * 90}
          y2={map.height - 24}
          stroke="url(#gridFade)"
          strokeOpacity="0.16"
        />
      ))}
      {Array.from({ length: 5 }).map((_, index) => (
        <line
          key={`grid-y-${index}`}
          x1={24}
          y1={90 + index * 90}
          x2={map.width - 24}
          y2={90 + index * 90}
          stroke="url(#gridFade)"
          strokeOpacity="0.16"
        />
      ))}
      <ellipse
        cx={map.center.x + 12}
        cy={map.center.y + 28}
        rx="72"
        ry="18"
        fill="rgba(15,23,42,0.55)"
      />
      <circle cx={map.center.x} cy={map.center.y} r="26" fill="url(#centralGlow)" />
      <circle cx={map.center.x} cy={map.center.y} r="48" fill="none" stroke="rgba(96,165,250,0.25)" />
      <text x={map.center.x - 38} y={map.center.y - 42} fill="#f8fafc" fontSize="15" fontWeight="700">
        Centrale
      </text>
      <text x={map.center.x - 52} y={map.center.y + 84} fill="#cbd5e1" fontSize="12">
        Backhaul internet
      </text>
      <line
        x1={map.center.x}
        y1={map.center.y}
        x2={map.center.x + 140}
        y2={map.center.y}
        stroke="rgba(96,165,250,0.28)"
        strokeWidth="2"
      />
      {map.sites.map((site) => {
        const apCount = candidate?.ap.count ?? 0
        const perSite = apCount > 0 ? Math.max(1, Math.ceil(apCount / Math.max(1, map.sites.length))) : 0
        return (
          <g key={site.id}>
            <line
              x1={map.center.x}
              y1={map.center.y}
              x2={site.x}
              y2={site.y}
              stroke="rgba(148,163,184,0.46)"
              strokeWidth="2"
            />
            <circle cx={site.x} cy={site.y} r="12" fill="rgba(167,139,250,0.92)" />
            <circle cx={site.x} cy={site.y} r="30" fill="rgba(167,139,250,0.08)" />
            <circle cx={site.x} cy={site.y} r="48" fill="none" stroke="rgba(167,139,250,0.18)" />
            <text x={site.x - 16} y={site.y - 18} fill="#f8fafc" fontSize="13" fontWeight="700">
              {site.label}
            </text>
            <text x={site.x - 18} y={site.y + 22} fill="#cbd5e1" fontSize="11">
              {formatDecimal(site.distanceKm)} km
            </text>
            <text x={site.x - 16} y={site.y + 38} fill="#cbd5e1" fontSize="11">
              {formatNumber(perSite)} AP
            </text>
            <circle cx={site.x} cy={site.y} r="4" fill="#e2e8f0" />
          </g>
        )
      })}
      {map.apNodes.map((apNode) => (
        <g key={apNode.id}>
          <circle
            cx={apNode.x}
            cy={apNode.y}
            r={Math.max(10, apNode.radius)}
            fill="rgba(96,165,250,0.06)"
            stroke="rgba(96,165,250,0.18)"
          />
        </g>
      ))}
    </svg>
  )
}

function InventoryCard({
  title,
  items,
}: {
  title: string
  items: HardwareItem[]
}) {
  return (
    <Card className="planner-card" variant="outlined">
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="h6">{title}</Typography>
          <Typography variant="body2" color="text.secondary">
            {items.length} modèle(s) importé(s)
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {items.slice(0, 3).map((item) => (
              <Chip key={item.id} label={item.name} variant="outlined" />
            ))}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function NetworkPlanner() {
  const [planner, setPlanner] = useState<PlannerState>(defaultPlannerState)
  const [inventory, setInventory] = useState<HardwareItem[]>([])
  const [csvName, setCsvName] = useState<string>('Aucun CSV chargé')
  const [csvUrl, setCsvUrl] = useState<string>('')
  const [walkSeed, setWalkSeed] = useState(1)
  const [message, setMessage] = useState<string>('Importe un CSV pour lancer le Random Walk.')

  const ptpDistancesKm = useMemo(() => parseDistanceList(planner.ptpDistancesInput), [planner.ptpDistancesInput])

  const result = useMemo(() => {
    return runRandomWalk(
      inventory,
      {
        budget: planner.budget,
        requiredCoverageKm2: planner.requiredCoverageKm2,
        users: planner.users,
        avgMbpsPerUser: planner.avgMbpsPerUser,
        objectiveMode: planner.objectiveMode,
        iterations: planner.iterations,
        coverageOverlapFactor: planner.overlapFactor,
        apEdgeMarginMeters: planner.apEdgeMarginMeters,
        ptpDistancesKm,
      },
      `${walkSeed}:${csvName}`,
    )
  }, [csvName, inventory, planner, ptpDistancesKm, walkSeed])

  const grouped = useMemo(() => getInventoryStats(inventory), [inventory])

  function handlePlannerChange(field: keyof PlannerState) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      setPlanner((current) => ({
        ...current,
        [field]:
          field === 'objectiveMode'
            ? value
            : field === 'ptpDistancesInput'
              ? value
              : parsePositiveNumber(value, current[field] as number),
      }))
    }
  }

  function importRows(rows: Record<string, unknown>[], sourceLabel: string) {
    const parsed = parseHardwareRows(rows)
    setInventory(parsed)
    setCsvName(sourceLabel)
    setMessage(
      parsed.length > 0
        ? `CSV importé avec ${formatNumber(parsed.length)} équipement(s).`
        : 'Aucune ligne valide trouvée dans ce CSV.',
    )
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (resultData) => {
        importRows(resultData.data as Record<string, unknown>[], file.name)
      },
      error: () => setMessage('Impossible de lire ce fichier CSV.'),
    })
  }

  async function importFromUrl() {
    if (!csvUrl.trim()) return
    try {
      const response = await fetch(csvUrl)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const text = await response.text()
      const parsed = Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: true,
      })
      importRows(parsed.data, csvUrl)
    } catch {
      setMessage("L'import depuis l'URL a échoué.")
    }
  }

  const best = result.best
  const distancesSummary = ptpDistancesKm.length > 0 ? ptpDistancesKm : [0]
  const budgetUsage = best ? Math.min(100, (best.metrics.budgetYear1 / Math.max(1, planner.budget)) * 100) : 0

  return (
    <Box className="planner-shell">
      <Stack spacing={3}>
        <Paper className="planner-intro" elevation={0}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="overline" color="primary.light">
                Random Walk Heuristic · CSV Driven
              </Typography>
              <Typography variant="h4" sx={{ mt: 1, mb: 1 }}>
                Moteur de décision WISP à partir de tes données importées
              </Typography>
                  <Typography color="text.secondary" sx={{ maxWidth: 920 }}>
                L’application importe ton CSV, explore les combinaisons par Random Walk,
                classe les résultats selon le coût ou la couverture, et affiche les
                meilleures architectures avec front de Pareto, budget détaillé et topologie.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip label="Coût d’abord" color="primary" />
              <Chip label="Couverture prioritaire" color="secondary" />
              <Chip label="Pareto global" color="info" />
              <Chip label="AP omnidirectionnels" color="success" />
              <Chip label="Marge AP 100 m" color="warning" />
            </Stack>
          </Stack>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} lg={4}>
            <Card className="planner-card" variant="outlined">
              <CardContent>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="h6">Import CSV</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Charge des équipements réels depuis un fichier local ou une URL.
                    </Typography>
                  </Box>
                  <TextField
                    fullWidth
                    label="URL du CSV"
                    value={csvUrl}
                    onChange={(event) => setCsvUrl(event.target.value)}
                    placeholder="https://..."
                  />
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button variant="contained" onClick={importFromUrl}>
                      Importer depuis l’URL
                    </Button>
                    <Button variant="outlined" component="label">
                      Charger un fichier
                      <input hidden type="file" accept=".csv,text/csv" onChange={handleFile} />
                    </Button>
                    <DemoCsvButton
                      onLoaded={(csvText) => {
                        const parsed = Papa.parse<Record<string, unknown>>(csvText, {
                          header: true,
                          skipEmptyLines: true,
                        })
                        importRows(parsed.data, 'wisp-demo-hardware.csv')
                      }}
                    />
                    <DownloadTemplateButton />
                  </Stack>
                  <Divider />
                  <Typography variant="body2" color="text.secondary">
                    Source: {csvName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Catégories: {formatNumber(result.summary.backhaul)} backhaul ·{' '}
                    {formatNumber(result.summary.core)} core · {formatNumber(result.summary.ptp)} PTP ·{' '}
                    {formatNumber(result.summary.ap)} AP
                  </Typography>
                  <Alert severity={inventory.length > 0 ? 'success' : 'info'} variant="outlined">
                    {message}
                  </Alert>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={8}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <MetricCard label="Inventaire" value={formatNumber(inventory.length)} hint="Équipements importés." />
              </Grid>
              <Grid item xs={12} md={3}>
                <MetricCard label="Clients" value={formatNumber(planner.users)} hint="Contrainte de population." />
              </Grid>
              <Grid item xs={12} md={3}>
                <MetricCard label="Couverture" value={`${formatNumber(planner.requiredCoverageKm2)} km²`} hint="Zone à couvrir." />
              </Grid>
              <Grid item xs={12} md={3}>
                <MetricCard label="Budget" value={formatCurrency(planner.budget)} hint="Budget maximum." />
              </Grid>
            </Grid>

            <Paper className="planner-panel" elevation={0}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">Paramètres de recherche</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Random Walk, couverture, demande utilisateur et distances PTP.
                  </Typography>
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Budget"
                      type="number"
                      value={planner.budget}
                      onChange={handlePlannerChange('budget')}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Couverture requise (km²)"
                      type="number"
                      value={planner.requiredCoverageKm2}
                      onChange={handlePlannerChange('requiredCoverageKm2')}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Clients"
                      type="number"
                      value={planner.users}
                      onChange={handlePlannerChange('users')}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Mbps / client"
                      type="number"
                      value={planner.avgMbpsPerUser}
                      onChange={handlePlannerChange('avgMbpsPerUser')}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Distances PTP (km)"
                      value={planner.ptpDistancesInput}
                      onChange={handlePlannerChange('ptpDistancesInput')}
                      helperText="Sépare les valeurs avec virgules ou retour à la ligne."
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      fullWidth
                      label="Itérations"
                      type="number"
                      value={planner.iterations}
                      onChange={handlePlannerChange('iterations')}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      fullWidth
                      label="Overlap"
                      type="number"
                      value={planner.overlapFactor}
                      onChange={handlePlannerChange('overlapFactor')}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      fullWidth
                      label="Marge AP (m)"
                      type="number"
                      value={planner.apEdgeMarginMeters}
                      onChange={handlePlannerChange('apEdgeMarginMeters')}
                      helperText="On retire cette marge du rayon utile de chaque AP."
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <FormControl>
                      <FormLabel>Priorité d’optimisation</FormLabel>
                      <RadioGroup
                        row
                        value={planner.objectiveMode}
                        onChange={handlePlannerChange('objectiveMode')}
                      >
                        <FormControlLabel value="budget" control={<Radio />} label="Budget" />
                        <FormControlLabel value="coverage" control={<Radio />} label="Couverture" />
                        <FormControlLabel value="global" control={<Radio />} label="Global" />
                      </RadioGroup>
                    </FormControl>
                  </Grid>
                </Grid>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button variant="contained" onClick={() => setWalkSeed((value) => value + 1)}>
                    Relancer Random Walk
                  </Button>
                  <Chip variant="outlined" label={`Distances: ${formatNumber(distancesSummary.length)}`} />
                  <Chip variant="outlined" label={`Vues valides: ${formatNumber(result.validCandidates.length)}`} />
                  <Chip variant="outlined" label={`Visites: ${formatNumber(result.visited.length)}`} />
                </Stack>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid item xs={12} lg={4}>
            <InventoryCard title="Backhaul" items={grouped.BACKHAUL} />
          </Grid>
          <Grid item xs={12} lg={4}>
            <InventoryCard title="Core" items={grouped.CORE} />
          </Grid>
          <Grid item xs={12} lg={4}>
            <InventoryCard title="PTP" items={grouped.PTP} />
          </Grid>
          <Grid item xs={12} lg={4}>
            <InventoryCard title="AP" items={grouped.AP} />
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid item xs={12} xl={7}>
            <Paper className="planner-panel" elevation={0}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">Meilleure combinaison</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Le moteur choisit le plan le plus proche de la contrainte choisie,
                    puis propose les alternatives proches.
                  </Typography>
                </Box>

                {best ? (
                  <>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip label={`${best.backhaul.count} backhaul`} color="primary" />
                      <Chip label={`${best.core.count} core`} color="secondary" />
                      <Chip label={`${best.ptp.count} paires PTP`} color="info" />
                      <Chip label={`${best.ap.count} AP`} color="success" />
                    </Stack>

                    <Grid container spacing={2}>
                      <Grid item xs={12} md={3}>
                        <MetricCard
                          label="Coût année 1"
                          value={formatCurrency(best.metrics.budgetYear1)}
                          hint="Matériel + abonnement 12 mois."
                          tone={best.metrics.budgetYear1 <= planner.budget ? 'success' : 'danger'}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <MetricCard
                          label="Couverture"
                          value={`${formatDecimal(best.metrics.coverageRatio)}x`}
                          hint="Comparé à l’exigence."
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <MetricCard
                          label="Débit"
                          value={`${formatDecimal(best.metrics.throughputRatio)}x`}
                          hint="Comparé à la demande."
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <MetricCard
                          label="Reste budget"
                          value={formatCurrency(best.metrics.budgetRemaining)}
                          hint="Après 12 mois."
                          tone={best.metrics.budgetRemaining >= 0 ? 'success' : 'danger'}
                        />
                      </Grid>
                    </Grid>

                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, budgetUsage)}
                      sx={{ height: 10, borderRadius: 999 }}
                      color={best.metrics.budgetRemaining >= 0 ? 'success' : 'error'}
                    />

                    <ResultTable candidate={best} />
                  </>
                ) : (
                  <Alert severity="warning" variant="outlined">
                    Importe un CSV contenant au moins un équipement par catégorie:
                    BACKHAUL, CORE, PTP et AP.
                  </Alert>
                )}
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} xl={5}>
            <Paper className="planner-panel" elevation={0}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">Topologie & carte</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Vue pseudo-3D des emplacements PTP, de la centrale et des
                    zones AP omnidirectionnelles.
                  </Typography>
                </Box>
                <DeploymentMap
                  candidate={best}
                  distancesKm={ptpDistancesKm}
                  overlapFactor={planner.overlapFactor}
                  apEdgeMarginMeters={planner.apEdgeMarginMeters}
                />
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid item xs={12} xl={7}>
            <Paper className="planner-panel" elevation={0}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">Front de Pareto</Typography>
                  <Typography variant="body2" color="text.secondary">
                    On conserve les solutions non dominées: coût, couverture,
                    capacité et contraintes physiques.
                  </Typography>
                </Box>
                <ParetoChart candidates={result.paretoFront} />
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} xl={5}>
            <Paper className="planner-panel" elevation={0}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">Solutions proches</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Les alternatives les plus proches de la meilleure solution.
                  </Typography>
                </Box>

                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Plan</TableCell>
                        <TableCell align="right">Coût</TableCell>
                        <TableCell align="right">Couverture</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {result.paretoFront.slice(0, 5).map((candidate, index) => (
                        <TableRow key={`${candidate.score}-${index}`}>
                          <TableCell>
                            {candidate.backhaul.count} / {candidate.core.count} / {candidate.ptp.count} / {candidate.ap.count}
                          </TableCell>
                          <TableCell align="right">{formatCurrency(candidate.metrics.budgetYear1)}</TableCell>
                          <TableCell align="right">
                            {formatDecimal(candidate.metrics.coverageRatio)}x
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Stack>
    </Box>
  )
}
