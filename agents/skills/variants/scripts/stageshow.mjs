// Finds the stageshow skill installed beside this one and borrows its browser.
import { existsSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(realpathSync(fileURLToPath(import.meta.url)))
export const stageshow = resolve(here, '../../stageshow')
if (!existsSync(resolve(stageshow, 'node_modules'))) {
  console.error(`stageshow is missing or not installed at ${stageshow}. Run npm install there.`)
  process.exit(2)
}
// The GPU path of headless Chrome sometimes repeats the top-left of a large
// 2x capture as tiles, so boards are drawn in software.
export const launchBrowser = async () => {
  const { chromium } = createRequire(resolve(stageshow, 'package.json'))('playwright-core')
  const path = process.env.CHROME_PATH
  return chromium.launch({ ...(path ? { executablePath: path } : { channel: 'chrome' }), args: ['--disable-gpu'] })
}
