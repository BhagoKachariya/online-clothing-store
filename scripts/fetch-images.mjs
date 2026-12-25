// Downloads clothing photos from Unsplash into public/images using the names the store expects.
// Usage:  UNSPLASH_ACCESS_KEY=your_key npm run images      (free key: https://unsplash.com/developers)
// Needs Node 18+. Credits are written to public/images/CREDITS.txt (Unsplash asks for credit).
import { mkdir, writeFile } from 'node:fs/promises'

const KEY = process.env.UNSPLASH_ACCESS_KEY
if (!KEY) { console.error('Set UNSPLASH_ACCESS_KEY first. Get a free key at https://unsplash.com/developers'); process.exit(1) }

// collection id, search query, product ids in that collection
const groups = [
  ['dresses', 'woman wearing dress fashion', [1, 2, 3]],
  ['tops', 'woman wearing shirt top fashion', [4, 5, 6]],
  ['kurtas', 'indian woman kurta', [7, 8, 9]],
  ['jackets', 'woman denim jacket blazer fashion', [10, 11, 12]],
  ['bottoms', 'woman trousers skirt jeans fashion', [13, 14, 15]],
  ['occasion', 'indian woman lehenga saree gown', [16, 17, 18]],
]
const dir = new URL('../public/images/', import.meta.url)
await mkdir(dir, { recursive: true })
const credits = []

const save = async (url, name) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Download failed: ${url}`)
  await writeFile(new URL(name, dir), Buffer.from(await res.arrayBuffer()))
}

for (const [col, query, pids] of groups) {
  const r = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=portrait&per_page=40&client_id=${KEY}`)
  if (!r.ok) throw new Error(`Unsplash error ${r.status} for "${query}"`)
  const { results } = await r.json()
  if (results.length < 13) console.warn(`Only ${results.length} photos for ${col}; some images will repeat.`)
  const pick = (i) => results[i % results.length]
  await save(pick(0).urls.regular, `c${col}-1.jpg`)
  credits.push(`c${col}-1.jpg: ${pick(0).user.name} ${pick(0).links.html}`)
  let k = 0
  for (const pid of pids) for (let n = 1; n <= 4; n++) {
    const ph = pick(k++)
    await save(ph.urls.regular, `p${pid}-${n}.jpg`)
    credits.push(`p${pid}-${n}.jpg: ${ph.user.name} ${ph.links.html}`)
  }
  console.log(`Done: ${col}`)
}
await writeFile(new URL('CREDITS.txt', dir), 'Photos from Unsplash (https://unsplash.com)\n' + credits.join('\n') + '\n')
console.log('All images saved to public/images. Run npm run dev to see them.')
