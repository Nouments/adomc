export type HardwareCategory = 'BACKHAUL' | 'CORE' | 'PTP' | 'AP'
export type ObjectiveMode = 'budget' | 'coverage' | 'global'

export interface HardwareItem {
  id: string
  name: string
  category: HardwareCategory
  manufacturer: string
  model: string
  price: number
  monthlyCost: number
  throughputMbps: number
  coverageKm2: number
  maxClients: number
  maxDistanceKm: number
  ports: number
  omni: boolean
  source: string
}

export interface PlannerInput {
  budget: number
  requiredCoverageKm2: number
  users: number
  avgMbpsPerUser: number
  objectiveMode: ObjectiveMode
  iterations: number
  coverageOverlapFactor: number
  apEdgeMarginMeters: number
}

export interface SelectedItem {
  model: HardwareItem
  count: number
}

export interface CandidateMetrics {
  demandMbps: number
  coverageRequirementKm2: number
  coverageProvidedKm2: number
  coverageRatio: number
  siteCount: number
  siteDistancesKm: number[]
  usersCapacity: number
  throughputCapacityMbps: number
  throughputRatio: number
  portsRequired: number
  portsAvailable: number
  budgetHardware: number
  budgetMonthly: number
  budgetYear1: number
  budgetRemaining: number
  saturationRatio: number
  distancePenalty: number
  valid: boolean
}

export interface Candidate {
  backhaul: SelectedItem
  core: SelectedItem
  ptp: SelectedItem
  ap: SelectedItem
  metrics: CandidateMetrics
  objectives: [number, number, number, number, number]
  score: number
}

export interface PlannerResult {
  best: Candidate | null
  paretoFront: Candidate[]
  visited: Candidate[]
  validCandidates: Candidate[]
  summary: {
    backhaul: number
    core: number
    ptp: number
    ap: number
  }
}

const CATEGORY_ALIASES: Record<string, HardwareCategory> = {
  BACKHAUL: 'BACKHAUL',
  BACK_HAUL: 'BACKHAUL',
  INTERNET: 'BACKHAUL',
  STARLINK: 'BACKHAUL',
  FIBER: 'BACKHAUL',
  LTE: 'BACKHAUL',
  CORE: 'CORE',
  ROUTER: 'CORE',
  ROUTEUR: 'CORE',
  GATEWAY: 'CORE',
  PTP: 'PTP',
  POINT_TO_POINT: 'PTP',
  POINTTOPOINT: 'PTP',
  LINK: 'PTP',
  AP: 'AP',
  ACCESS_POINT: 'AP',
  ACCESSPOINT: 'AP',
  WIFI: 'AP',
}

function safeString(value: unknown) {
  return String(value ?? '').trim()
}

function parseNumberLike(value: unknown) {
  const normalized = safeString(value).replace(/[^\d,.-]/g, '').replace(',', '.')
  if (!normalized) return 0
  const parsed = Number.parseFloat(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

function parseBooleanLike(value: unknown) {
  const normalized = safeString(value).toLowerCase()
  return ['1', 'true', 'yes', 'oui', 'y', 'oui'].includes(normalized)
}

function normalizeCategory(value: unknown): HardwareCategory | null {
  const normalized = safeString(value).toUpperCase().replace(/\s+/g, '_')
  if (!normalized) return null
  return CATEGORY_ALIASES[normalized] ?? null
}

function pickField(row: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && safeString(row[key]) !== '') {
      return row[key]
    }
  }
  return undefined
}

function areaFromRadiusKm(radiusKm: number) {
  return Math.PI * radiusKm * radiusKm
}

function effectiveApCoverageKm2(rawCoverageKm2: number, edgeMarginMeters: number) {
  if (rawCoverageKm2 <= 0) return 0
  const rawRadiusKm = Math.sqrt(rawCoverageKm2 / Math.PI)
  const netRadiusKm = Math.max(0, rawRadiusKm - edgeMarginMeters / 1000)
  return areaFromRadiusKm(netRadiusKm)
}

export function parseHardwareRows(rows: Record<string, unknown>[]) {
  const items: HardwareItem[] = []

  rows.forEach((row, index) => {
    const category =
      normalizeCategory(pickField(row, 'category', 'type', 'equipment_type', 'role')) ??
      null
    if (!category) return

    const manufacturer = safeString(pickField(row, 'manufacturer', 'brand', 'vendor'))
    const model = safeString(pickField(row, 'model', 'series', 'sku'))
    const name =
      safeString(pickField(row, 'name', 'label', 'title')) ||
      [manufacturer, model].filter(Boolean).join(' ').trim() ||
      `${category} ${index + 1}`

    const radiusKm = parseNumberLike(
      pickField(row, 'coverage_radius_km', 'radius_km', 'radius', 'range_km'),
    )
    const coverageKm2Field = parseNumberLike(
      pickField(row, 'coverage_km2', 'coverage_area_km2', 'coverage', 'surface_km2'),
    )
    const coverageKm2 = coverageKm2Field > 0 ? coverageKm2Field : radiusKm > 0 ? areaFromRadiusKm(radiusKm) : 0

    const item: HardwareItem = {
      id: `${category}-${index}-${name}`.replace(/\s+/g, '-').toLowerCase(),
      name,
      category,
      manufacturer,
      model,
      price: parseNumberLike(pickField(row, 'price', 'hardware_cost', 'capex', 'cost')),
      monthlyCost: parseNumberLike(
        pickField(row, 'monthly_cost', 'subscription_cost', 'monthly', 'opex'),
      ),
      throughputMbps: parseNumberLike(
        pickField(row, 'throughput_mbps', 'throughput', 'capacity_mbps', 'speed_mbps'),
      ),
      coverageKm2,
      maxClients: parseNumberLike(pickField(row, 'max_clients', 'clients', 'client_capacity')),
      maxDistanceKm: parseNumberLike(
        pickField(row, 'max_distance_km', 'distance_km', 'range', 'distance'),
      ),
      ports: parseNumberLike(pickField(row, 'ports', 'port_count', 'ethernet_ports')),
      omni: parseBooleanLike(pickField(row, 'omni', 'omnidirectional', 'directional')),
      source: safeString(pickField(row, 'source', 'url', 'reference', 'notes')),
    }

    items.push(item)
  })

  return items
}

export function splitByCategory(items: HardwareItem[]) {
  return {
    backhaul: items.filter((item) => item.category === 'BACKHAUL'),
    core: items.filter((item) => item.category === 'CORE'),
    ptp: items.filter((item) => item.category === 'PTP'),
    ap: items.filter((item) => item.category === 'AP'),
  }
}

export function summarizeInventory(items: HardwareItem[]) {
  const grouped = splitByCategory(items)
  return {
    backhaul: grouped.backhaul.length,
    core: grouped.core.length,
    ptp: grouped.ptp.length,
    ap: grouped.ap.length,
  }
}

function hashString(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomInt(rng: () => number, min: number, max: number) {
  if (max <= min) return min
  return Math.floor(rng() * (max - min + 1)) + min
}

function weightedChoice<T>(items: T[], rng: () => number, weightFn: (item: T) => number) {
  const weights = items.map((item) => Math.max(0.0001, weightFn(item)))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let threshold = rng() * total
  for (let index = 0; index < items.length; index += 1) {
    threshold -= weights[index]
    if (threshold <= 0) return items[index]
  }
  return items[items.length - 1]
}

function clampMin(value: number, minimum: number) {
  return Math.max(minimum, Math.floor(value))
}

function normalizeCoverageRequirement(coverageKm2: number, overlapFactor: number) {
  return coverageKm2 * Math.max(1, overlapFactor)
}

function bestModel(items: HardwareItem[], mode: HardwareCategory, input: PlannerInput) {
  if (items.length === 0) return null
  const demand = Math.max(1, input.users * input.avgMbpsPerUser)
  return items.reduce((best, item) => {
    const currentScore = modelScore(item, mode, demand)
    if (!best) return { item, score: currentScore }
    const bestScore = modelScore(best.item, mode, demand)
    return currentScore < bestScore ? { item, score: currentScore } : best
  }, null as null | { item: HardwareItem; score: number })?.item ?? items[0]
}

function modelScore(item: HardwareItem, category: HardwareCategory, demandMbps: number) {
  const throughput = Math.max(1, item.throughputMbps)
  const price = Math.max(1, item.price)

  switch (category) {
    case 'BACKHAUL':
      return price * 0.45 + Math.max(0, item.monthlyCost) * 12 + demandMbps / throughput
    case 'CORE':
      return price * 0.4 + Math.max(1, item.ports) * 12 - throughput / 1000
    case 'PTP':
      return price * 0.35 + demandMbps / throughput + Math.max(0, 100 - item.maxDistanceKm) * 0.02
    case 'AP':
      return price * 0.35 + demandMbps / throughput - Math.max(0, item.coverageKm2) * 0.03
    default:
      return price
  }
}

function deriveMinimumCounts(
  models: { backhaul: HardwareItem; core: HardwareItem; ptp: HardwareItem; ap: HardwareItem },
  input: PlannerInput,
) {
  const demandMbps = input.users * input.avgMbpsPerUser
  const coverageRequirementKm2 = normalizeCoverageRequirement(
    input.requiredCoverageKm2,
    input.coverageOverlapFactor,
  )

  const apMinByUsers = clampMin(
    Math.ceil(input.users / Math.max(1, models.ap.maxClients || 1)),
    1,
  )
  const apEffectiveCoverageKm2 = effectiveApCoverageKm2(models.ap.coverageKm2, input.apEdgeMarginMeters)
  const apMinByCoverage = clampMin(
    Math.ceil(coverageRequirementKm2 / Math.max(0.0001, apEffectiveCoverageKm2 || 0.0001)),
    1,
  )
  const apMinByThroughput = clampMin(
    Math.ceil(demandMbps / Math.max(1, models.ap.throughputMbps || demandMbps)),
    1,
  )
  const apCount = Math.max(apMinByUsers, apMinByCoverage, apMinByThroughput)

  const siteCount = Math.max(1, input.ptpDistancesKm.length || 1)
  const ptpMinBySites = siteCount
  const ptpMinByThroughput = clampMin(
    Math.ceil(demandMbps / Math.max(1, models.ptp.throughputMbps || demandMbps)),
    1,
  )
  const ptpPairCount = Math.max(ptpMinBySites, ptpMinByThroughput)

  const backhaulMin = clampMin(
    Math.ceil(demandMbps / Math.max(1, models.backhaul.throughputMbps || demandMbps)),
    1,
  )
  const backhaulCount = backhaulMin

  const portsRequired = backhaulCount + apCount + ptpPairCount * 2
  const coreCount = Math.max(
    1,
    Math.ceil(portsRequired / Math.max(1, models.core.ports || 1)),
    Math.ceil(demandMbps / Math.max(1, models.core.throughputMbps || demandMbps)),
  )

  return { backhaulCount, coreCount, ptpPairCount, apCount }
}

function mutateModel(
  current: HardwareItem,
  pool: HardwareItem[],
  rng: () => number,
  demandMbps: number,
) {
  if (pool.length === 0) return current
  const selected = weightedChoice(
    pool,
    rng,
    (item) => 1 / Math.max(1, modelScore(item, current.category, demandMbps)),
  )
  return selected ?? current
}

function buildCandidate(
  models: { backhaul: HardwareItem; core: HardwareItem; ptp: HardwareItem; ap: HardwareItem },
  input: PlannerInput,
  slack: { backhaul: number; core: number; ptp: number; ap: number },
) {
  const demandMbps = input.users * input.avgMbpsPerUser
  const coverageRequirementKm2 = normalizeCoverageRequirement(
    input.requiredCoverageKm2,
    input.coverageOverlapFactor,
  )

  const backhaulCount = clampMin(slack.backhaul, 1)
  const coreCount = clampMin(slack.core, 1)
  const ptpPairCount = clampMin(slack.ptp, 1)
  const apCount = clampMin(slack.ap, 1)

  const backhaulCapacity = backhaulCount * Math.max(1, models.backhaul.throughputMbps || demandMbps)
  const coreThroughput = coreCount * Math.max(1, models.core.throughputMbps || demandMbps)
  const ptpCapacity = ptpPairCount * Math.max(1, models.ptp.throughputMbps || demandMbps)
  const apCoverage = apCount * Math.max(0.0001, effectiveApCoverageKm2(models.ap.coverageKm2, input.apEdgeMarginMeters) || 0.0001)
  const apUserCapacity = apCount * Math.max(1, models.ap.maxClients || 1)
  const apThroughput = apCount * Math.max(1, models.ap.throughputMbps || demandMbps)

  const throughputCapacityMbps = Math.min(backhaulCapacity, coreThroughput, ptpCapacity, apThroughput)
  const saturationRatio = demandMbps / Math.max(1, throughputCapacityMbps)
  const coverageRatio = apCoverage / Math.max(0.0001, coverageRequirementKm2)
  const throughputRatio = throughputCapacityMbps / Math.max(1, demandMbps)

  const portsRequired = backhaulCount + apCount + ptpPairCount * 2
  const portsAvailable = coreCount * Math.max(1, models.core.ports || 1)

  const distancePenalty = input.ptpDistancesKm.reduce((sum, distance) => {
    return distance > models.ptp.maxDistanceKm ? sum + (distance - models.ptp.maxDistanceKm) : sum
  }, 0)

  const budgetHardware =
    backhaulCount * models.backhaul.price +
    coreCount * models.core.price +
    ptpPairCount * models.ptp.price +
    apCount * models.ap.price
  const budgetMonthly = backhaulCount * models.backhaul.monthlyCost
  const budgetYear1 = budgetHardware + budgetMonthly * 12
  const budgetRemaining = input.budget - budgetYear1

  const valid =
    budgetYear1 <= input.budget &&
    coverageRatio >= 1 &&
    saturationRatio <= 1 &&
    portsAvailable >= portsRequired &&
    distancePenalty <= 0

  const coverageDeficitPenalty = coverageRatio >= 1 ? 0 : (1 - coverageRatio) * 1_000_000
  const throughputDeficitPenalty = saturationRatio <= 1 ? 0 : (saturationRatio - 1) * 1_000_000
  const portDeficitPenalty = portsAvailable >= portsRequired ? 0 : (portsRequired - portsAvailable) * 100_000
  const distancePenaltyCost = distancePenalty * 10_000
  const budgetPenalty = budgetYear1 > input.budget ? (budgetYear1 - input.budget) * 100 : 0

  let score = budgetYear1 + coverageDeficitPenalty + throughputDeficitPenalty + portDeficitPenalty + distancePenaltyCost + budgetPenalty
  if (input.objectiveMode === 'coverage') {
    score =
      coverageDeficitPenalty +
      budgetYear1 * 0.15 +
      throughputDeficitPenalty +
      portDeficitPenalty +
      distancePenaltyCost +
      budgetPenalty
  }
  if (input.objectiveMode === 'global') {
    score =
      budgetYear1 * 0.4 +
      (1 / Math.max(0.1, coverageRatio)) * 250_000 +
      (1 / Math.max(0.1, throughputRatio)) * 200_000 +
      distancePenaltyCost +
      portDeficitPenalty +
      budgetPenalty
  }

  const objectives: [number, number, number, number, number] = [
    budgetYear1,
    -coverageRatio,
    -throughputRatio,
    distancePenalty,
    portsRequired - portsAvailable,
  ]

  return {
    backhaul: { model: models.backhaul, count: backhaulCount },
    core: { model: models.core, count: coreCount },
    ptp: { model: models.ptp, count: ptpPairCount },
    ap: { model: models.ap, count: apCount },
    metrics: {
      demandMbps,
      coverageRequirementKm2,
      coverageProvidedKm2: apCoverage,
      coverageRatio,
      usersCapacity: apUserCapacity,
      throughputCapacityMbps,
      throughputRatio,
      portsRequired,
      portsAvailable,
      budgetHardware,
      budgetMonthly,
      budgetYear1,
      budgetRemaining,
      saturationRatio,
      distancePenalty,
      valid,
    },
    objectives,
    score,
  } satisfies Candidate
}

function betterByMode(candidate: Candidate, other: Candidate | null, mode: ObjectiveMode) {
  if (!other) return true
  const candidateValid = candidate.metrics.valid
  const otherValid = other.metrics.valid
  if (candidateValid !== otherValid) return candidateValid

  if (mode === 'coverage') {
    if (candidate.metrics.coverageRatio !== other.metrics.coverageRatio) {
      return candidate.metrics.coverageRatio > other.metrics.coverageRatio
    }
    if (candidate.metrics.budgetYear1 !== other.metrics.budgetYear1) {
      return candidate.metrics.budgetYear1 < other.metrics.budgetYear1
    }
  } else {
    if (candidate.metrics.budgetYear1 !== other.metrics.budgetYear1) {
      return candidate.metrics.budgetYear1 < other.metrics.budgetYear1
    }
    if (candidate.metrics.coverageRatio !== other.metrics.coverageRatio) {
      return candidate.metrics.coverageRatio > other.metrics.coverageRatio
    }
  }

  if (candidate.metrics.throughputRatio !== other.metrics.throughputRatio) {
    return candidate.metrics.throughputRatio > other.metrics.throughputRatio
  }
  if (candidate.metrics.distancePenalty !== other.metrics.distancePenalty) {
    return candidate.metrics.distancePenalty < other.metrics.distancePenalty
  }
  return candidate.score < other.score
}

function dominates(candidate: Candidate, other: Candidate) {
  const a = candidate.objectives
  const b = other.objectives
  let strictlyBetter = false
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] > b[index]) return false
    if (a[index] < b[index]) strictlyBetter = true
  }
  return strictlyBetter
}

function paretoFront(candidates: Candidate[]) {
  const front: Candidate[] = []
  candidates.forEach((candidate) => {
    if (!candidate.metrics.valid) return
    const dominated = front.some((existing) => dominates(existing, candidate))
    if (dominated) return
    for (let index = front.length - 1; index >= 0; index -= 1) {
      if (dominates(candidate, front[index])) {
        front.splice(index, 1)
      }
    }
    front.push(candidate)
  })
  return front.sort((left, right) => left.metrics.budgetYear1 - right.metrics.budgetYear1)
}

function mutateCandidate(
  current: Candidate,
  pools: { backhaul: HardwareItem[]; core: HardwareItem[]; ptp: HardwareItem[]; ap: HardwareItem[] },
  input: PlannerInput,
  rng: () => number,
) {
  const demandMbps = input.users * input.avgMbpsPerUser
  let backhaulModel = current.backhaul.model
  let coreModel = current.core.model
  let ptpModel = current.ptp.model
  let apModel = current.ap.model

  const mutationRoll = rng()
  if (mutationRoll < 0.25) backhaulModel = mutateModel(current.backhaul.model, pools.backhaul, rng, demandMbps)
  else if (mutationRoll < 0.5) coreModel = mutateModel(current.core.model, pools.core, rng, demandMbps)
  else if (mutationRoll < 0.75) ptpModel = mutateModel(current.ptp.model, pools.ptp, rng, demandMbps)
  else apModel = mutateModel(current.ap.model, pools.ap, rng, demandMbps)

  const models = { backhaul: backhaulModel, core: coreModel, ptp: ptpModel, ap: apModel }
  const minima = deriveMinimumCounts(models, input)

  const slackScale = input.objectiveMode === 'coverage' ? 4 : 2
  const slack = {
    backhaul: minima.backhaulCount + randomInt(rng, 0, slackScale),
    core: minima.coreCount + randomInt(rng, 0, slackScale),
    ptp: minima.ptpPairCount + randomInt(rng, 0, slackScale + 1),
    ap: minima.apCount + randomInt(rng, 0, slackScale + 5),
  }

  if (input.objectiveMode === 'budget') {
    slack.backhaul = minima.backhaulCount + randomInt(rng, 0, 1)
    slack.core = minima.coreCount + randomInt(rng, 0, 1)
    slack.ptp = minima.ptpPairCount + randomInt(rng, 0, 1)
    slack.ap = minima.apCount + randomInt(rng, 0, 2)
  }

  return buildCandidate(models, input, slack)
}

function seedCandidate(
  pools: { backhaul: HardwareItem[]; core: HardwareItem[]; ptp: HardwareItem[]; ap: HardwareItem[] },
  input: PlannerInput,
  rng: () => number,
) {
  const backhaul = bestModel(pools.backhaul, 'BACKHAUL', input) ?? pools.backhaul[0]
  const core = bestModel(pools.core, 'CORE', input) ?? pools.core[0]
  const ptp = bestModel(pools.ptp, 'PTP', input) ?? pools.ptp[0]
  const ap = bestModel(pools.ap, 'AP', input) ?? pools.ap[0]
  if (!backhaul || !core || !ptp || !ap) {
    throw new Error('Inventory incomplete: each category must contain at least one item.')
  }

  const models = { backhaul, core, ptp, ap }
  const minima = deriveMinimumCounts(models, input)
  const slack = {
    backhaul: minima.backhaulCount + randomInt(rng, 0, 1),
    core: minima.coreCount + randomInt(rng, 0, 1),
    ptp: minima.ptpPairCount + randomInt(rng, 0, 1),
    ap: minima.apCount + randomInt(rng, 0, 3),
  }

  return buildCandidate(models, input, slack)
}

export function runRandomWalk(
  inventory: HardwareItem[],
  input: PlannerInput,
  seedKey: string,
): PlannerResult {
  const pools = splitByCategory(inventory)
  const summary = summarizeInventory(inventory)
  const demandMbps = input.users * input.avgMbpsPerUser

  if (
    pools.backhaul.length === 0 ||
    pools.core.length === 0 ||
    pools.ptp.length === 0 ||
    pools.ap.length === 0
  ) {
    return {
      best: null,
      paretoFront: [],
      visited: [],
      validCandidates: [],
      summary,
    }
  }

  const seed = hashString(
    JSON.stringify({
      seedKey,
      input,
      summary,
      demandMbps,
      inventory: inventory.map((item) => item.id),
    }),
  )
  const rng = createRng(seed)

  const visited: Candidate[] = []
  const current = seedCandidate(pools, input, rng)
  visited.push(current)

  let best: Candidate | null = current
  let walker = current

  const walkCount = Math.max(1, input.iterations)
  for (let index = 0; index < walkCount; index += 1) {
    const next = mutateCandidate(walker, pools, input, rng)
    visited.push(next)
    if (betterByMode(next, walker, input.objectiveMode)) {
      walker = next
    }
    if (betterByMode(next, best, input.objectiveMode)) {
      best = next
    }
  }

  const validCandidates = visited.filter((candidate) => candidate.metrics.valid)
  const pareto = paretoFront(validCandidates)
  if (input.objectiveMode === 'global') {
    const globalBest = pareto[0] ?? best
    best = globalBest ?? best
  }

  if (!best && pareto.length > 0) {
    best = pareto[0]
  }

  return {
    best,
    paretoFront: pareto,
    visited,
    validCandidates,
    summary,
  }
}

export function buildDeploymentMap(
  distancesKm: number[],
  candidate: Candidate | null,
  coverageOverlapFactor: number,
  apEdgeMarginMeters: number,
) {
  const maxDistance = Math.max(1, ...distancesKm, 1)
  const width = 1000
  const height = 560
  const center = { x: 150, y: height / 2 }
  const radius = 270

  const sites = distancesKm.map((distance, index) => {
    const spread = distancesKm.length > 1 ? index / (distancesKm.length - 1) : 0.5
    const angle = -50 + spread * 100
    const scale = 0.48 + (distance / maxDistance) * 0.52
    const x = center.x + Math.cos((angle * Math.PI) / 180) * radius * scale
    const y = center.y + Math.sin((angle * Math.PI) / 180) * radius * 0.58
    return {
      id: `site-${index}`,
      label: `Site ${index + 1}`,
      distanceKm: distance,
      x,
      y,
      angle,
    }
  })

  const apCount = candidate?.ap.count ?? 0
  const apCoverageKm2 = candidate
    ? effectiveApCoverageKm2(candidate.ap.model.coverageKm2, apEdgeMarginMeters)
    : 0
  const apCoverageRadiusKm = Math.sqrt(Math.max(0, apCoverageKm2) / Math.PI)

  const apNodes =
    apCount > 0
      ? sites.flatMap((site, siteIndex) => {
          const perSite = Math.max(1, Math.ceil(apCount / Math.max(1, sites.length)))
          return Array.from({ length: perSite }, (_, apIndex) => {
            const offsetAngle = (apIndex / Math.max(1, perSite)) * Math.PI * 2
            const orbit = 22 + apIndex * 10
            return {
              id: `ap-${siteIndex}-${apIndex}`,
              x: site.x + Math.cos(offsetAngle) * orbit,
              y: site.y + Math.sin(offsetAngle) * orbit,
              radius: apCoverageRadiusKm * 34 * coverageOverlapFactor,
            }
          })
        })
      : []

  return {
    width,
    height,
    center,
    sites,
    apNodes,
  }
}

export function formatHardwareLabel(item: HardwareItem) {
  const parts = [item.manufacturer, item.model].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : item.name
}
