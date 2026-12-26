#!/usr/bin/env node
// Compose one decision image (1280x720 layout) from a JSON spec and finished PNGs.
//   node board.mjs <board.json> <out.png> [--scale 2]
// Image paths in the spec are absolute or relative to the spec. Exits 1 when a check fails.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { launchBrowser } from './stageshow.mjs'

const [specPath, outPath, ...rest] = process.argv.slice(2)
if (!specPath || !outPath) {
  console.error('usage: board.mjs <board.json> <out.png> [--scale 2]')
  process.exit(2)
}
const scale = rest[0] === '--scale' ? Number(rest[1]) : 2
const out = resolve(outPath)
if (!(scale >= 2)) throw new Error('--scale must be 2 or more')
const spec = JSON.parse(readFileSync(specPath, 'utf8'))
const problems = []

const need = (value, name) => { if (!value?.length) problems.push(`missing "${name}"`) }
need(spec.where, 'where')
need(spec.who, 'who')
need(spec.solution, 'solution')
if (!(spec.options?.length >= 2 && spec.options.length <= 4)) problems.push('"options" needs 2 to 4 entries')
if (!spec.problem?.img) problems.push('"problem.img" is missing: show the real screen as it is today')
const marks = spec.problem?.marks ?? []
if (!(marks.length >= 1 && marks.length <= 3)) problems.push('"problem.marks" needs 1 to 3 entries')
for (const m of marks) {
  if (m.box && (m.box.length !== 4 || m.box.some((n) => !(n >= 0 && n <= 100)))) problems.push(`mark "${m.says}": box is [x, y, w, h] in percent`)
}
for (const [i, o] of (spec.options ?? []).entries()) {
  need(o.name, `options[${i}].name`)
  need(o.line, `options[${i}].line`)
  need(o.imgs, `options[${i}].imgs`)
}
if (problems.length) {
  console.error(`Spec problems:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}

const base = dirname(resolve(specPath))
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }
const inline = (path) => {
  const type = MIME[extname(path).toLowerCase()]
  if (!type) throw new Error(`Unsupported image: ${path}`)
  return `data:${type};base64,${readFileSync(resolve(base, path)).toString('base64')}`
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// An image entry is a path, or { src, density, frame }. density: export pixels per layout pixel.
const picture = (entry) => {
  const { src, density = 2, frame = 'none' } = typeof entry === 'string' ? { src: entry } : entry
  if (!['none', 'phone', 'window'].includes(frame)) throw new Error(`Unknown frame "${frame}"`)
  return `<span class="shot ${frame}" data-density="${Number(density)}"><img src="${inline(src)}" alt=""></span>`
}

const css = `
*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:720px;overflow:hidden;background:#1c1c1c;color:#f3f3f3;font:14.5px/20px Inter,-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
#board{position:absolute;inset:40px 48px;display:grid;grid-template-columns:var(--left,400px) minmax(0,1fr);column-gap:48px;align-items:center}
.where{font-size:15px;line-height:21px;font-weight:600}.where i{margin:0 8px;font-style:normal;color:#7d7d7d}
.who{margin-top:2px;font-size:13.5px;color:#a8a8a8}
h2{font-size:19px;line-height:26px;font-weight:700;letter-spacing:-.018em}h2 small{margin-left:10px;font-size:13.5px;font-weight:400;letter-spacing:0;color:#a8a8a8}
#left h2{margin:20px 0 9px}
.now{position:relative;width:fit-content;max-width:100%}.now img{display:block;max-width:100%;max-height:270px;border-radius:10px}
.now span{position:absolute;border-radius:7px;box-shadow:0 0 0 2px #e5383b}
.num{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#e5383b;color:#fff;font-size:12px;line-height:1;font-weight:700}
.now .num{position:absolute;top:-9px;left:-9px}
ol{display:flex;flex-direction:column;gap:9px;margin-top:15px;list-style:none}
li{display:grid;grid-template-columns:20px minmax(0,1fr);column-gap:11px;color:#bdbdbd}li strong{display:block;font-weight:600;color:#f3f3f3}
.solution{font-size:15.5px;line-height:22px}
#options{display:grid;gap:20px;margin-top:10px}
.option{min-width:0}.name{display:flex;align-items:center;gap:9px;font-size:16px;line-height:26px;font-weight:600}
.name b{display:grid;place-items:center;flex:none;width:26px;height:26px;border-radius:7px;background:#f3f3f3;color:#111;font-size:14px}
.line{margin:4px 0 10px;font-size:13.5px;line-height:19px;color:#bdbdbd}
.shots{display:flex;gap:12px;align-items:flex-start}.shots.column{flex-direction:column}
.shot{display:block;flex:none;overflow:hidden}.shot img{display:block;width:100%;height:100%}
.phone{border-radius:28px;box-shadow:0 0 0 1px #000 inset,0 0 0 1px #6a6a6a}.window{border-radius:9px;box-shadow:0 0 0 1px #4a4a4a}`

const html = `<!doctype html><meta charset="utf-8"><style>${css}</style><div id="board"><div id="left">
<div class="where">${spec.where.map(esc).join('<i>/</i>')}</div><div class="who">${esc(spec.who)}</div>
<h2>The problem</h2><div class="now"><img src="${inline(spec.problem.img)}" alt="">${marks.map((m, i) => m.box ? `<span style="left:${m.box[0]}%;top:${m.box[1]}%;width:${m.box[2]}%;height:${m.box[3]}%"><b class="num">${i + 1}</b></span>` : '').join('')}</div>
<ol>${marks.map((m, i) => `<li><b class="num">${i + 1}</b><span><strong>${esc(m.says)}</strong>${esc(m.more ?? '')}</span></li>`).join('')}</ol>
<h2>My solution</h2><div class="solution">${esc(spec.solution)}</div></div>
<div id="right"><h2>Your options${spec.note ? `<small>${esc(spec.note)}</small>` : ''}</h2><div id="options">
${spec.options.map((o, i) => `<div class="option"><div class="name"><b>${'ABCD'[i]}</b>${esc(o.name)}</div><div class="line">${esc(o.line)}</div><div class="shots">${o.imgs.map(picture).join('')}</div></div>`).join('')}
</div></div></div>`

const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale })
  await page.setContent(html, { waitUntil: 'load' })
  const result = await page.evaluate(() => {
    const all = (q, root = document) => [...root.querySelectorAll(q)]
    const board = document.querySelector('#board')
    const grid = document.querySelector('#options')
    const options = all('.option').map((el) => ({
      el,
      shots: all('.shot', el).map((s) => {
        const img = s.querySelector('img')
        return { s, w: img.naturalWidth / Number(s.dataset.density), h: img.naturalHeight / Number(s.dataset.density) }
      }),
    }))
    // Try every arrangement and keep the one that shows the mockups largest.
    const fits = []
    for (const left of [400, 360, 320]) for (let cols = 1; cols <= options.length; cols++) for (const column of [false, true]) {
      const rows = Math.ceil(options.length / cols)
      const cellW = (1184 - 48 - left - 20 * (cols - 1)) / cols
      const cellH = (640 - 36 - 20 * (rows - 1)) / rows - 60
      const k = Math.min(1, ...options.map(({ shots }) => {
        const gaps = 12 * (shots.length - 1)
        const w = shots.map((x) => x.w), h = shots.map((x) => x.h)
        const sum = (a) => a.reduce((x, y) => x + y, 0)
        return column
          ? Math.min(cellW / Math.max(...w), (cellH - gaps) / sum(h))
          : Math.min((cellW - gaps) / sum(w), cellH / Math.max(...h))
      }))
      fits.push({ left, cols, column, k, score: k * (1 - (400 - left) / 800) })
    }
    const best = fits.sort((a, b) => b.score - a.score)[0]
    board.style.setProperty('--left', `${best.left}px`)
    grid.style.gridTemplateColumns = `repeat(${best.cols}, minmax(0, 1fr))`
    for (const { el, shots } of options) {
      el.querySelector('.shots').classList.toggle('column', best.column)
      for (const { s, w, h } of shots) { s.style.width = `${w * best.k}px`; s.style.height = `${h * best.k}px` }
    }
    const faults = []
    for (const el of all('#left > *, #right > h2, .option, .name, .line, .shot, .now span')) {
      const r = el.getBoundingClientRect()
      if (r.left < 39 || r.top < 39 || r.right > 1241 || r.bottom > 681) faults.push(`${el.className || el.tagName} "${el.textContent.trim().slice(0, 40)}" is less than 40px from an edge`)
    }
    for (const el of all('.line')) if (el.offsetHeight > 20) faults.push(`option line wraps, shorten it: "${el.textContent}"`)
    for (const el of all('.name')) if (el.offsetHeight > 27) faults.push(`option name wraps, shorten it: "${el.textContent}"`)
    for (const el of all('.where')) if (el.offsetHeight > 22) faults.push('"where" wraps, shorten it')
    return { faults, best }
  })
  mkdirSync(dirname(out), { recursive: true })
  const png = await page.screenshot({ path: out })
  // A broken capture repeats the left half on the right.
  const tiled = await page.evaluate(async (src) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0)
    const half = img.width / 2
    const a = ctx.getImageData(0, 0, half, img.height).data, b = ctx.getImageData(half, 0, half, img.height).data
    let different = 0
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 8) different++
    return different / (a.length / 4) < 0.001
  }, `data:image/png;base64,${png.toString('base64')}`)
  if (tiled) result.faults.push('the capture is broken (repeated tiles), run it again')
  console.log(`${out}\n${1280 * scale}x${720 * scale}, mockups at ${Math.round(result.best.k * 100)}% of their design size`)
  if (result.best.k < 0.5) result.faults.push(`mockups shrink to ${Math.round(result.best.k * 100)}%: crop them to the part that changes, draw them narrower, or show fewer options`)
  if (result.faults.length) {
    console.error(`Checks failed:\n- ${result.faults.join('\n- ')}`)
    process.exitCode = 1
  } else console.log('Checks passed')
} finally {
  await browser.close()
}
