import Fuse from "fuse.js"

type Best = { item: string; similarity: number; score: number } | null

export function bestMatch(list: string[], query: string, minSimilarity = 0.75): Best {
    const fuse = new Fuse(list, { includeScore: true, threshold: 1 - minSimilarity })
    const [best] = fuse.search(query, { limit: 1 })
    if (!best) return null
    const similarity = 1 - (best.score ?? 1)
    return similarity >= minSimilarity ? { item: best.item, similarity, score: best.score as number } : null
}
