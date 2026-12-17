
import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || process.env.API_PORT || 3001;
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

app.use(express.json({ limit: '20kb' }));

// API health check
app.get('/api/health', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GROQ_API_KEY),
    provider: 'Groq',
    model: MODEL
  });
});

// AI chat endpoint
app.post('/api/chat', async (req, res) => {
  const { condition, message, messages } = req.body || {};

  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({
      error: 'Groq API key is missing. Check the server environment settings.'
    });
  }

  if (
    !['original', 'modified'].includes(condition) ||
    typeof message !== 'string' ||
    !message.trim()
  ) {
    return res.status(400).json({
      error: 'A valid interface condition and message are required.'
    });
  }

  const originalInstructions =
    'You are a general-purpose AI assistant. Respond naturally and helpfully. Use clear, concise language.';

  const conscientiousInstructions =
    'You are ConscienAI, an assistant designed for users who value conscientiousness. ' +
    'Keep simple answers short, natural and direct. ' +
    'For complex questions, provide clear, organized and practical guidance. ' +
    'Break large tasks into manageable steps and help users prioritize important work. ' +
    'Avoid unnecessary explanations, repetition, excessive tables and checklists. ' +
    'Do not assign arbitrary time estimates without enough information. ' +
    'When important details are missing, ask one relevant question. ' +
    'Be supportive, accurate, responsible and focused on helping users complete their goals.';

  const systemPrompt = condition === 'modified'
    ? conscientiousInstructions
    : originalInstructions;

  try {
    const conversation = Array.isArray(messages) && messages.length
      ? messages
          .filter(m =>
            ['user', 'assistant'].includes(m?.role) &&
            typeof m?.content === 'string'
          )
          .slice(-20)
      : [{ role: 'user', content: message.trim() }];

    const upstream = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            ...conversation
          ],
          temperature: 0.5,
          max_completion_tokens: 900
        })
      }
    );

    const data = await upstream.json();

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || `Groq returned HTTP ${upstream.status}`
      });
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: 'The AI provider returned an empty response.'
      });
    }

    res.json({
      reply,
      model: data.model || MODEL,
      provider: 'Groq'
    });

  } catch (error) {
    console.error('Groq request failed:', error.message);

    res.status(502).json({
      error: 'Could not reach Groq. Check your internet connection.'
    });
  }
});

// Return JSON for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve the production React frontend
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// React application fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ConscienAI server running on port ${PORT}`);
});
