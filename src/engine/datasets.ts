import type { DatasetType, DatasetConfig, Document } from './types'
import { createPRNG, zipfSample } from './prng'

export const DATASET_FIELDS: Record<DatasetType, string[]> = {
  leafybank: ['_id', 'userId', 'timestamp', 'category', 'region'],
  ecommerce: ['orderId', 'customerId', 'createdAt', 'orderDate', 'year', 'status', 'region'],
  iot: ['deviceId', 'ts', 'siteId', 'reading'],
}

const CATEGORIES = ['transfers', 'payments', 'deposits', 'withdrawals', 'alerts', 'statements', 'loans', 'investments']
const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const REGIONS = ['US', 'EU', 'APAC']
const REGION_WEIGHTS = [0.5, 0.3, 0.2]

export function generateDataset(type: DatasetType, config: DatasetConfig, seed: number): Document[] {
  switch (type) {
    case 'leafybank': return generateLeafyBank(config, seed)
    case 'ecommerce': return generateEcommerce(config, seed)
    case 'iot': return generateIoT(config, seed)
  }
}

function pickRegion(rng: ReturnType<typeof createPRNG>): string {
  const r = rng.nextFloat()
  let cumulative = 0
  for (let i = 0; i < REGIONS.length; i++) {
    cumulative += REGION_WEIGHTS[i]!
    if (r < cumulative) return REGIONS[i]!
  }
  return REGIONS[REGIONS.length - 1]!
}

function generateLeafyBank(config: DatasetConfig, seed: number): Document[] {
  const rng = createPRNG(seed)
  const { docCount, userCount = 100, zipfSkew = 1.0 } = config
  const docs: Document[] = []
  const baseTs = 1700000000

  for (let i = 0; i < docCount; i++) {
    const userIdx = zipfSample(userCount, zipfSkew, rng)
    docs.push({
      _id: (i + 1).toString(16).padStart(24, '0'),
      userId: `u${userIdx}`,
      timestamp: baseTs + i * 60 + rng.nextInt(0, 30),
      category: CATEGORIES[rng.nextInt(0, CATEGORIES.length)]!,
      region: pickRegion(rng),
    })
  }
  return docs
}

function generateEcommerce(config: DatasetConfig, seed: number): Document[] {
  const rng = createPRNG(seed)
  const { docCount } = config
  const docs: Document[] = []
  const currentYear = new Date().getFullYear()
  const startYear = 2021
  const yearSpan = currentYear - startYear + 1
  const yearWeights = Array.from({ length: yearSpan }, (_, i) => {
    const y = startYear + i
    return y === currentYear ? 0.4 : 0.6 / (yearSpan - 1)
  })

  for (let i = 0; i < docCount; i++) {
    const r = rng.nextFloat()
    let cumulative = 0
    let year = currentYear
    for (let y = 0; y < yearSpan; y++) {
      cumulative += yearWeights[y]!
      if (r < cumulative) { year = startYear + y; break }
    }
    const dayOfYear = rng.nextInt(1, 366)
    const orderDate = new Date(year, 0, dayOfYear).getTime() / 1000
    docs.push({
      orderId: i + 1,
      customerId: `c${rng.nextInt(0, 5000)}`,
      createdAt: orderDate + rng.nextInt(0, 86400),
      orderDate: Math.floor(orderDate),
      year,
      status: STATUSES[rng.nextInt(0, STATUSES.length)]!,
      region: pickRegion(rng),
    })
  }
  return docs
}

function generateIoT(config: DatasetConfig, seed: number): Document[] {
  const rng = createPRNG(seed)
  const { docCount, deviceCount = 100, siteCount = 20 } = config
  const docs: Document[] = []
  const baseTs = 1700000000

  for (let i = 0; i < docCount; i++) {
    docs.push({
      deviceId: `dev${rng.nextInt(0, deviceCount)}`,
      ts: baseTs + i * 10 + rng.nextInt(0, 5),
      siteId: `site${rng.nextInt(0, siteCount)}`,
      reading: Math.round(rng.nextFloat() * 10000) / 100,
    })
  }
  return docs
}
