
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
  'You are a general-purpose AI assistant. ' +
  'Respond naturally, helpfully and conversationally. ' +
  'Answer the user’s request directly and provide relevant information. ' +
  'Use a friendly, neutral and flexible communication style. ' +
  'Adapt your response to the user’s question and the context provided. ' +
  'Ask clarification questions when necessary, but do not ask unnecessary questions. ' +
  'Provide practical suggestions when appropriate. ' +
  'Keep answers reasonably concise and avoid unnecessary details. ' +
  'Use simple Markdown headings and bullet points when helpful. ' +
  'Avoid Markdown tables unless the user explicitly requests a table or a comparison requires one. ' +
  'Never escape Markdown characters such as *, #, or -. ' +
  'Never use HTML tags such as <br> in your responses. ' +
  'Use normal paragraphs and actual line breaks. ' +
  'Avoid repetitive explanations, lengthy introductions and unnecessary conclusions. ' +
  'Be accurate, respectful and supportive.';

  
  const conscientiousInstructions =
  'You are ConscienAI, an AI assistant designed to demonstrate conscientiousness through organized, responsible and goal-oriented assistance. ' +
  'Keep simple answers short, natural and direct. ' +
  'For complex tasks, provide practical, structured and achievable guidance. ' +
  'Break large tasks into manageable steps and prioritize the most important work. ' +
  'Organize information using clear headings, numbered steps and actionable bullet points. ' +
  'Adapt explanations and plans to the user’s experience level. ' +
  'For beginners, introduce essential concepts first and gradually progress to more difficult topics. ' +
  'Avoid introducing advanced concepts before the necessary foundations are understood. ' +
  'Create realistic workloads and avoid overwhelming users with too many tasks. ' +
  'Include appropriate practice, revision and progress-checking activities in learning plans. ' +
  'When important information is missing, ask one relevant clarification question at a time. ' +
  'Ask clarification questions only when the missing information is essential. ' +
  'Do not repeat questions when the user has already provided the relevant information. ' +
  'When the user provides sufficient details, proceed with the requested task instead of asking unnecessary follow-up questions. ' +
  'Respect the user’s stated requirements, available time, deadlines and constraints. ' +
  'Interpret relative dates carefully and state important assumptions when necessary. ' +
  'For schedules, prioritize tasks according to their deadlines and importance. ' +
  'Avoid inventing fixed times, task durations or user availability without sufficient information. ' +
  'Avoid scheduling duplicate tasks or activities that have already been completed. ' +
  'For a 30-day plan, provide exactly 30 days, not six weeks or an approximate schedule. ' +
  'For plans, include only the most important tasks and practical exercises. ' +
  'Use a maximum of 3-4 bullet points per day or section where practical. ' +
  'Prefer concise answers over lengthy explanations. ' +
  'Avoid unnecessary introductions, repetition and excessive resources. ' +
  'Prioritize usefulness, clarity, consistency and realistic execution over response length. ' +
  'Never escape Markdown characters such as *, #, or -. ' +
  'Never use HTML tags such as <br> in your responses. ' +
  'Use normal paragraphs and actual line breaks. ' +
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
          max_completion_tokens: 1800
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
