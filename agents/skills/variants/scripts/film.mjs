#!/usr/bin/env node
// Film views of one stageshow example on a private preview server, then stop it.
//   node film.mjs <example> <outDir> <view>... [--clip <seconds>]
// Writes <outDir>/<view>.png, or <view>.mp4 with --clip.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { resolve } from 'node:path'
import { stageshow } from './stageshow.mjs'

const args = process.argv.slice(2)
const at = args.indexOf('--clip')
const seconds = at < 0 ? 0 : Number(args.splice(at, 2)[1])
const [example, dir, ...views] = args
if (!example || !dir || !views.length || (at >= 0 && !(seconds > 0))) {
  console.error('usage: film.mjs <example> <outDir> <view>... [--clip <seconds>]')
  process.exit(2)
}
if (!existsSync(resolve(stageshow, 'examples', example, 'index.tsx'))) {
  console.error(`No example at ${resolve(stageshow, 'examples', example)}`)
  process.exit(2)
}
const outDir = resolve(dir)
if (outDir.startsWith('/Volumes/') && !existsSync(outDir.split('/').slice(0, 3).join('/'))) {
  console.error('That drive is not mounted.')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })

const port = await new Promise((done) => {
  const probe = createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)) })
})
const vite = spawn(process.execPath, [resolve(stageshow, 'node_modules/vite/bin/vite.js'), 'playground', '--config', 'playground/vite.config.ts', '--port', String(port), '--strictPort'], { cwd: stageshow, stdio: 'ignore' })
const stop = () => vite.kill()
process.on('exit', stop)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1))

const origin = `http://127.0.0.1:${port}`
const deadline = Date.now() + 30_000
while (!(await fetch(origin).then((r) => r.ok, () => false))) {
  if (Date.now() > deadline || vite.exitCode !== null) { console.error('The preview server did not start.'); process.exit(2) }
  await new Promise((r) => setTimeout(r, 200))
}
const run = (script, list) => new Promise((done) => {
  const child = spawn(process.execPath, [resolve(stageshow, 'scripts', script), ...list], { cwd: stageshow })
  let log = ''
  child.stdout.on('data', (d) => { log += d })
  child.stderr.on('data', (d) => { log += d })
  child.on('close', (code) => done({ code, log }))
})
let failed = false
const film = async (view) => {
  const url = `${origin}/?capture=${encodeURIComponent(example)}&view=${encodeURIComponent(view)}`
  const out = resolve(outDir, `${view}.${seconds ? 'mp4' : 'png'}`)
  const { code, log } = seconds
    ? await run('record.mjs', [url, out, String(seconds)])
    : await run('film.mjs', [url, '--select', '#example .ss-stage', '--still', '--width', '1600', '--pad', '0', '--out', out])
  if (code !== 0 || !existsSync(out)) { failed = true; console.error(`${view} failed:\n${log.slice(-1200)}`) } else console.log(out)
}
// Stills film three at a time. Clips go one by one, so load never drops their frames.
const queue = [...views]
await Promise.all(Array.from({ length: seconds ? 1 : 3 }, async () => { while (queue.length) await film(queue.shift()) }))
process.exit(failed ? 1 : 0)
