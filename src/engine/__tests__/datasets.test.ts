import { describe, test, expect } from 'vitest'
import { generateDataset, DATASET_FIELDS } from '../datasets'

describe('LeafyBank', () => {
  const config = { docCount: 500, userCount: 100, zipfSkew: 1.0 }

  test('deterministic', () => {
    const a = generateDataset('leafybank', config, 42)
    const b = generateDataset('leafybank', config, 42)
    expect(a).toEqual(b)
  })

  test('fields', () => {
    const docs = generateDataset('leafybank', config, 1)
    for (const doc of docs) {
      expect(doc).toHaveProperty('_id')
      expect(doc).toHaveProperty('userId')
      expect(doc).toHaveProperty('timestamp')
      expect(doc).toHaveProperty('category')
      expect(doc).toHaveProperty('region')
    }
  })

  test('_id monotonic', () => {
    const docs = generateDataset('leafybank', config, 1)
    for (let i = 0; i < docs.length - 1; i++) {
      expect(docs[i]!._id! < docs[i + 1]!._id!).toBe(true)
    }
  })

  test('timestamp monotonic', () => {
    const docs = generateDataset('leafybank', config, 1)
    for (let i = 0; i < docs.length - 1; i++) {
      expect(docs[i]!.timestamp! <= docs[i + 1]!.timestamp!).toBe(true)
    }
  })

  test('category cardinality', () => {
    const docs = generateDataset('leafybank', { docCount: 1000, userCount: 100, zipfSkew: 1.0 }, 1)
    const categories = new Set(docs.map(d => d.category))
    expect(categories.size).toBe(8)
  })

  test('region values', () => {
    const docs = generateDataset('leafybank', config, 1)
    const regions = new Set(docs.map(d => d.region))
    for (const r of regions) {
      expect(['US', 'EU', 'APAC']).toContain(r)
    }
  })

  test('Zipf skew concentrates users', () => {
    const docs = generateDataset('leafybank', { docCount: 10000, userCount: 1000, zipfSkew: 2.0 }, 55)
    const counts = new Map<string | number | null | undefined, number>()
    for (const doc of docs) {
      counts.set(doc.userId, (counts.get(doc.userId) ?? 0) + 1)
    }
    const sorted = [...counts.values()].sort((a, b) => b - a)
    const top10 = sorted.slice(0, 10).reduce((s, v) => s + v, 0)
    expect(top10 / 10000).toBeGreaterThan(0.4)
  })
})

describe('Ecommerce', () => {
  const config = { docCount: 500 }

  test('fields', () => {
    const docs = generateDataset('ecommerce', config, 1)
    for (const doc of docs) {
      expect(doc).toHaveProperty('orderId')
      expect(doc).toHaveProperty('customerId')
      expect(doc).toHaveProperty('createdAt')
      expect(doc).toHaveProperty('status')
      expect(doc).toHaveProperty('region')
    }
  })

  test('status cardinality', () => {
    const docs = generateDataset('ecommerce', { docCount: 1000 }, 1)
    const statuses = new Set(docs.map(d => d.status))
    expect(statuses.size).toBe(5)
  })
})

describe('IoT', () => {
  const config = { docCount: 500, deviceCount: 50 }

  test('fields', () => {
    const docs = generateDataset('iot', config, 1)
    for (const doc of docs) {
      expect(doc).toHaveProperty('deviceId')
      expect(doc).toHaveProperty('ts')
      expect(doc).toHaveProperty('siteId')
      expect(doc).toHaveProperty('reading')
    }
  })

  test('ts monotonic', () => {
    const docs = generateDataset('iot', config, 1)
    for (let i = 0; i < docs.length - 1; i++) {
      expect(docs[i]!.ts! <= docs[i + 1]!.ts!).toBe(true)
    }
  })
})

describe('DATASET_FIELDS', () => {
  test('has entries for all types', () => {
    expect(DATASET_FIELDS.leafybank).toContain('userId')
    expect(DATASET_FIELDS.ecommerce).toContain('orderId')
    expect(DATASET_FIELDS.iot).toContain('deviceId')
  })
})
