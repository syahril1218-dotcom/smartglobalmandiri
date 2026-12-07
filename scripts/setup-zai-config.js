/**
 * Prebuild script: Write .z-ai-config from ZAI_CONFIG env var.
 * This runs before next build on Vercel to make z-ai-web-dev-sdk work.
 */
const fs = require('fs')
const path = require('path')

const configPath = path.join(process.cwd(), '.z-ai-config')

const configJson = process.env.ZAI_CONFIG

if (configJson) {
  try {
    // Validate it's valid JSON
    JSON.parse(configJson)
    fs.writeFileSync(configPath, configJson)
    console.log('✓ .z-ai-config written from ZAI_CONFIG env var')
  } catch (e) {
    console.error('✗ ZAI_CONFIG env var is not valid JSON')
    process.exit(1)
  }
} else {
  // Check if .z-ai-config already exists (local dev)
  if (fs.existsSync(configPath)) {
    console.log('✓ .z-ai-config already exists (local dev)')
  } else {
    // Try to copy from /etc/.z-ai-config (sandbox environment)
    try {
      const etcConfig = fs.readFileSync('/etc/.z-ai-config', 'utf-8')
      fs.writeFileSync(configPath, etcConfig)
      console.log('✓ .z-ai-config copied from /etc/.z-ai-config')
    } catch {
      console.error('✗ No ZAI_CONFIG env var and no .z-ai-config file found')
      console.error('  Set ZAI_CONFIG env var on Vercel with the z-ai config JSON')
      // Don't exit 1 — let build continue, AI features will just fail gracefully
      console.error('  AI features will be disabled until config is provided')
    }
  }
}
