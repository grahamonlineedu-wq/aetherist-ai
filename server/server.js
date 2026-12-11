const express = require('express')
const cors = require('cors')
const path = require('path')
require('dotenv').config()

const app = express()

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Serve frontend build if it exists
const clientBuildPath = path.join(__dirname, '../client/dist')
app.use(express.static(clientBuildPath))

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Aetherist AI running',
    timestamp: new Date().toISOString()
  })
})

// TODO: Add your routes here
// app.post('/api/stt', ...)
// app.post('/api/tts', ...)
// app.post('/api/chat', ...)
// app.post('/api/export', ...) // PDF export with Puppeteer

// Catch-all: send React app for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(clientBuildPath, 'index.html'))
})

// CRITICAL FOR HF SPACES + RENDER: Use env PORT + bind to 0.0.0.0
const PORT = process.env.PORT || 7860
const HOST = '0.0.0.0'

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})
