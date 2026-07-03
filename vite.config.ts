import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import crypto from 'crypto'

function base64url(obj: object): string {
  return Buffer.from(JSON.stringify(obj))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

function generateSignature(sdkKey: string, sdkSecret: string, meetingNumber: string, role: number): string {
  const mn = meetingNumber.replace(/\s/g, '')
  const iat = Math.round(Date.now() / 1000) - 30
  const exp = iat + 7200

  const header = base64url({ alg: 'HS256', typ: 'JWT' })
  const payload = base64url({ sdkKey, appKey: sdkKey, mn, role, iat, exp, tokenExp: exp })
  const signingInput = `${header}.${payload}`
  const sig = crypto
    .createHmac('sha256', sdkSecret)
    .update(signingInput)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')

  return `${signingInput}.${sig}`
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const SDK_KEY = env.ZOOM_SDK_KEY
  const SDK_SECRET = env.ZOOM_SDK_SECRET

  return {
    server: { port: 5174, host: true },
    plugins: [
      react(),
      {
        name: 'zoom-signature-server',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.method === 'POST' && req.url === '/') {
              let body = ''
              req.on('data', (chunk: Buffer) => { body += chunk.toString() })
              req.on('end', () => {
                try {
                  const { meetingNumber, role } = JSON.parse(body)
                  const signature = generateSignature(SDK_KEY, SDK_SECRET, meetingNumber, role)
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ signature }))
                } catch {
                  res.statusCode = 500
                  res.end(JSON.stringify({ error: 'Signature generation failed' }))
                }
              })
            } else {
              next()
            }
          })
        },
      },
    ],
  }
})
