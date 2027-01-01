import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { OpenAI } from 'openai'
import puppeteer from 'puppeteer'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 7860

// === CORS: Allow Vercel + localhost ===
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL, // https://your-app.vercel.app
  /\.vercel\.app$/  // All Vercel preview deployments
]

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin like mobile apps or curl
    if (!origin) return callback(null, true)

    if (allowedOrigins.some(allowed => {
      if (typeof allowed === 'string') return allowed === origin
      return allowed.test(origin)
    })) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true
}))

app.use(express.json({ limit: '10mb' }))

// === Database Setup - Neon Postgres ===
let pool = null
if (process.env.DATABASE_URL) {
  const { Pool } = await import('pg')
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  })

  // Test connection
  pool.query('SELECT NOW()', (err) => {
    if (err) console.error('Neon DB connection error:', err.message)
    else console.log('✅ Neon Postgres connected')
  })
}

// === OpenAI Client ===
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

// === Groq Client - Fallback ===
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1'
})

// === Health Check ===
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
    db: pool ? 'connected' : 'not configured'
  })
})

// === Chat Endpoint ===
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array required' })
    }

    // Try OpenAI first, fallback to Groq
    let completion
    try {
      completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000
      })
    } catch (openaiError) {
      console.log('OpenAI failed, trying Groq:', openaiError.message)
      completion = await groq.chat.completions.create({
        model: 'llama-3.1-70b-versatile',
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000
      })
    }

    const aiMessage = completion.choices[0]?.message?.content || 'No response generated'

    // Optional: Save to Neon DB
    if (pool) {
      await pool.query(
        'INSERT INTO conversations (user_message, ai_response, created_at) VALUES ($1, $2, NOW())',
        [messages[messages.length - 1]?.content, aiMessage]
      ).catch(err => console.error('DB save error:', err.message))
    }

    res.json({
      message: aiMessage,
      model: completion.model
    })

  } catch (error) {
    console.error('Chat error:', error)
    res.status(500).json({
      error: 'Failed to generate response',
      details: error.message
    })
  }
})

// === PDF Export with Puppeteer ===
app.post('/api/export', async (req, res) => {
  let browser = null
  try {
    const { html } = req.body

    if (!html) {
      return res.status(400).json({ error: 'HTML content required' })
    }

    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    })

    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    })

    await browser.close()

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=aetherist-chat-${Date.now()}.pdf`)
    res.send(pdfBuffer)

  } catch (error) {
    console.error('PDF export error:', error)
    if (browser) await browser.close()
    res.status(500).json({
      error: 'Failed to generate PDF',
      details: error.message
    })
  }
})

// === Text to Speech - ElevenLabs ===
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice_id } = req.body

    if (!text) {
      return res.status(400).json({ error: 'Text required' })
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id || 'EXAVITQu4vr4xnSDxMaL'}`,
      {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': process.env.ELEVENLABS_API_KEY
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: { stability: 0.5, similarity_boost: 0.5 }
        })
      }
    )

    if (!response.ok) {
      throw new Error(`ElevenLabs API error: ${response.statusText}`)
    }

    const audioBuffer = await response.arrayBuffer()
    res.setHeader('Content-Type', 'audio/mpeg')
    res.send(Buffer.from(audioBuffer))

  } catch (error) {
    console.error('TTS error:', error)
    res.status(500).json({
      error: 'Failed to generate audio',
      details: error.message
    })
  }
})

// === Speech to Text - Deepgram ===
app.post('/api/stt', async (req, res) => {
  try {
    // Expects audio file in multipart/form-data
    res.status(501).json({ error: 'STT endpoint: upload audio file implementation needed' })
  } catch (error) {
    console.error('STT error:', error)
    res.status(500).json({
      error: 'Failed to transcribe audio',
      details: error.message
    })
  }
})

// === Start Server ===
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`)
  console.log(`📡 CORS enabled for Vercel domains`)
  console.log(`🗄️  Database: ${pool ? 'Neon connected' : 'Not configured'}`)
  console.log(`🤖 AI: OpenAI + Groq fallback ready`)
})
