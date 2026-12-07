/** Ensure z-ai-config is available at runtime (writes to /tmp on Vercel). */
import fs from 'fs'
import path from 'path'
import os from 'os'

let initialized = false

export function ensureZaiConfig() {
  if (initialized) return

  const configJson = process.env.ZAI_CONFIG

  if (configJson) {
    // Write to /tmp (writable on Vercel serverless)
    const tmpPath = '/tmp/.z-ai-config'
    try {
      fs.writeFileSync(tmpPath, configJson)
      // Also write to home dir and cwd as fallback
      const homePath = path.join(os.homedir(), '.z-ai-config')
      try { fs.writeFileSync(homePath, configJson) } catch { /* ignore */ }
      const cwdPath = path.join(process.cwd(), '.z-ai-config')
      try { fs.writeFileSync(cwdPath, configJson) } catch { /* ignore */ }
      // Set HOME to /tmp so SDK finds it
      process.env.HOME = '/tmp'
      initialized = true
    } catch (e) {
      console.error('Failed to write z-ai-config:', e)
    }
  } else {
    // Check if config already exists (local dev)
    const cwdPath = path.join(process.cwd(), '.z-ai-config')
    if (fs.existsSync(cwdPath) || fs.existsSync('/etc/.z-ai-config')) {
      initialized = true
    }
  }
}
