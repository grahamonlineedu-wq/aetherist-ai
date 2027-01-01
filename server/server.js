const express = require('express')
const cors = require('cors')
require('dotenv').config()

const app = express()

// === CORS CONFIG FOR VERCEL ===
// Add your Vercel URL after first deploy
const allowedOrigins = [
  'http://localhost:5173', // Local Vite dev
  'http://localhost:3000', // Local Next.js dev
  'https://aetherist-ai.vercel.app', // Replace with your actual Vercel URL
  'https://aetherist-ai-git-main-grahamonlineedu-wq.vercel.app', // Vercel preview URLs
  'https://aetherist-ai-grahamonlineedu-wq.vercel.app',
  process.env.FRONTEND_URL // Set this in HF Secrets if you want
].filter(Boolean)

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin like mobile apps, curl, Postman
    if (!origin) return callback(null, true)

    // Allow all Vercel preview deployments: *.vercel.app
    if (origin.endsWith('.vercel.app')) {
      return callback(null, true)
    }

    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true)
    } else {
      console.log('CORS blocked origin:', origin)
      return callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// === HEALTH CHECK ===
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Aetherist AI API running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development'
  })
})

app.get('/', (req, res) => {
  res.json({
    message: 'Aetherist AI Backend API',
    frontend: 'Deploy separately on Vercel',
    health: '/api/health',
    docs: 'See /api routes'
  })
})

// === YOUR API ROUTES ===

// OpenAI Chat
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body
    // const { OpenAI } = require('openai')
    // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    // const completion = await openai.chat.completions.create({
    //   model: 'gpt-4o',
    //   messages: messages
    // })
    // res.json(completion)

    res.json({
      message: 'Chat endpoint ready - add OpenAI logic',
      received: messages?.length || 0
    })
  } catch (error) {
    console.error('Chat error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Deepgram STT
app.post('/api/stt', async (req, res) => {
  try {
    // const { createClient } = require('@deepgram/sdk')
    // const deepgram = createClient(process.env.DEEPGRAM_API_KEY)
    // const { audio } = req.body // base64 or buffer
    // const { result } = await deepgram.listen.prerecorded.transcribeFile(
    //   audio,
    //   { model: 'nova-2', smart_format: true }
    // )
    // res.json(result)

    res.json({ message: 'STT endpoint ready - add Deepgram logic' })
  } catch (error) {
    console.error('STT error:', error)
    res.status(500).json({ error: error.message })
  }
})

// ElevenLabs TTS
app.post('/api/tts', async (req, res) => {
  try {
    // const { ElevenLabsClient } = require('elevenlabs')
    // const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })
    // const { text, voice_id } = req.body
    // const audio = await elevenlabs.textToSpeech.convert(voice_id, { text })
    // res.set('Content-Type', 'audio/mpeg')
    // audio.pipe(res)

    res.json({ message: 'TTS endpoint ready - add ElevenLabs logic' })
  } catch (error) {
    console.error('TTS error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Groq LLM
app.post('/api/groq', async (req, res) => {
  try {
    // const Groq = require('groq-sdk')
    // const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    // const { messages } = req.body
    // const completion = await groq.chat.completions.create({
    //   messages,
    //   model: 'llama-3.1-70b-versatile'
    // })
    // res.json(completion)

    res.json({ message: 'Groq endpoint ready - add Groq logic' })
  } catch (error) {
    console.error('Groq error:', error)
    res.status(500).json({ error: error.message })
  }
})

// PDF Export with Puppeteer
app.post('/api/export', async (req, res) => {
  try {
    // const puppeteer = require('puppeteer')
    // const { html } = req.body
    // const browser = await puppeteer.launch({
    //   executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium',
    //   args: ['--no-sandbox', '--disable-setuid-sandbox']
    // })
    // const page = await browser.newPage()
    // await page.setContent(html)
    // const pdf = await page.pdf({ format: 'A4' })
    // await browser.close()
    // res.set('Content-Type', 'application/pdf')
    // res.send(pdf)

    res.json({ message: 'PDF export ready - add Puppeteer logic' })
  } catch (error) {
    console.error('Export error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API route not found' })
})

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err)
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

// CRITICAL FOR HF SPACES: Bind to 0.0.0.0 not localhost
const PORT = process.env.PORT || 7860
const HOST = '0.0.0.0'

app.listen(PORT, HOST, () => {
  console.log(`Aetherist AI API running on http://${HOST}:${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
  console.log(`CORS enabled for Vercel domains`)
  console.log(`Health check: http://${HOST}:${PORT}/api/health`)
})
