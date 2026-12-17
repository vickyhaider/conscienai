# ConscienAI — React + Groq API prototype

A university prototype comparing a general-purpose AI interaction style with a conscientiousness-focused interaction style. Both conditions use the same Groq model; only the system instructions differ.

## Requirements

- Node.js 18 or newer
- A Groq account and API key (use the free plan if it is available to your account; rate limits apply)

## Setup

1. Extract the project ZIP and open a terminal in the `conscienai-react` folder.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your environment file:

   **Windows PowerShell:**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux:**
   ```bash
   cp .env.example .env
   ```

4. Open `.env` and replace `your_groq_api_key_here` with your own Groq API key. Keep this key private. Never paste it into React source code or commit `.env` to GitHub.
5. Start the frontend and backend together:

   ```bash
   npm run dev
   ```

6. Open the Vite address shown in the terminal, normally `http://localhost:5173`.

## Groq API configuration

The backend sends requests to Groq's OpenAI-compatible Chat Completions endpoint. The default model is `openai/gpt-oss-20b`; change `GROQ_MODEL` in `.env` if your Groq console shows a different model available to your account. API availability and free-tier rate limits can change, so check the Groq console before the experiment.

The API key is read only by `server.js` on the backend. The React browser app calls the local `/api/chat` endpoint and never receives the secret key.

## How the two conditions differ

- **Original:** neutral general-purpose system instruction; no added conscientiousness-specific checklist or progress behavior unless requested.
- **Modified:** same model, with instructions to organize useful responses into clear steps, identify requirements, offer checklists where appropriate, and finish with a completeness check or next action.

This controls the model provider and model ID across conditions, but the response content may naturally differ. Keep task prompts comparable and alternate test order (AB/BA) across participants.

## Experiment notes and limitations

- This is a prototype, not a validated personality assessment. The short screening questions included in the interface are illustrative and must not be described as a validated Big Five test.
- Obtain instructor approval for the screening and participant procedure before recruiting participants. Use anonymous codes, voluntary consent, and avoid collecting sensitive or identifying information.
- Experiment records are stored in the browser's localStorage on the device used for the session. Export CSV regularly and keep the file securely.
- Do not enter private participant information into the AI prompt. Groq processes API prompts; review its current privacy and data-retention terms before using it with participants.
- API free-tier access is subject to change and rate limits. A free account does not mean unlimited use.
- The dashboard calculates descriptive summaries; it does not establish statistical significance or prove that one interface is better.

## Build frontend

```bash
npm run build
```
