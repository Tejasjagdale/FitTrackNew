// Personal APK only. Keep the private snapshot outside the deployable web dist.
const { execFileSync } = require('node:child_process')
const { writeFileSync } = require('node:fs')
const { build, loadEnv } = require('vite')

async function run() {
  const repo = 'android/.gradle/fittrack-private-102'
  const outDir = 'android/.gradle/personal-web'
  const env = loadEnv('personal', process.cwd())
  const snapshot = {}
  for (const name of ['todo.json', 'progressData.json', 'workoutData.json']) {
    const raw = execFileSync('git', ['-C', repo, 'show', 'HEAD:' + name], { maxBuffer: 10000000 })
    snapshot[name] = JSON.parse(raw)
  }
  // Leave rejected tokens out of the package. Never copy desktop Git credentials.
  const token = env.VITE_GITHUB_TOKEN
  const result = token && await fetch('https://api.github.com/repos/Tejasjagdale/github-db/contents/todo.json', {
    headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(10000)
  }).catch(() => null)
  process.env.VITE_GITHUB_TOKEN = result?.ok ? token : ''
  console.log(result?.ok ? 'GitHub enabled' : 'Using device storage')
  await build({ mode: 'personal', build: { outDir, emptyOutDir: true }, logLevel: 'warn' })
  writeFileSync(outDir + '/snapshot.json', JSON.stringify(snapshot))
  process.env.FITTRACK_PRIVATE_WEB = outDir
  execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'copy', 'android'], { stdio: 'inherit' })
}
run().catch(error => { console.error(error.message); process.exitCode = 1 })
