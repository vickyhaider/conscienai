
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, MessageSquare, FlaskConical, BarChart3, ClipboardCheck, ShieldCheck, Plus, Download, RotateCcw, Clock3, CheckCircle2, ListChecks, Sparkles, Menu, X } from 'lucide-react';
import './style.css';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const TASKS = [
  { id:'assignment', title:'Plan a university assignment', prompt:'I have a university assignment due soon. Help me plan and complete it.', response:'Here is a practical assignment plan:\n\n1. Read the assignment brief and highlight every requirement.\n2. Divide the work into research, outline, first draft and revision.\n3. Set a small deadline for each stage.\n4. Complete the draft and check it against the brief.\n5. Proofread, format and submit the final file.\n\nStart by identifying the deadline and required sections.' },
  { id:'presentation', title:'Prepare a class presentation', prompt:'I need to prepare a class presentation. Help me organize the work.', response:'A clear presentation workflow:\n\n1. Confirm the topic, audience and time limit.\n2. Gather reliable information and select the key points.\n3. Arrange the content into an introduction, main points and conclusion.\n4. Create simple slides with readable text.\n5. Rehearse and check the timing.\n\nBefore presenting, verify that every required topic is covered.' },
  { id:'study', title:'Create a study schedule', prompt:'Help me make a realistic study schedule for my upcoming exams.', response:'A manageable study routine:\n\n1. List the subjects and exam dates.\n2. Break each subject into smaller topics.\n3. Prioritize difficult and high-weight topics.\n4. Assign focused study blocks with short breaks.\n5. Review progress at the end of each day and adjust tomorrow’s plan.\n\nKeep one flexible revision block for unfinished work.' }
];

const QUESTIONS = [
  'I usually plan my work before I begin.',
  'I keep track of tasks and deadlines.',
  'I try to complete work carefully and thoroughly.',
  'I prefer clear steps when a task is complicated.',
  'I check my work to make sure requirements are not missed.'
];

const CONSENT = 'I understand that this is a voluntary classroom prototype experiment. My participation is optional, my responses will be stored locally in this browser for the demonstration, and I may stop at any time. I will not enter sensitive personal information.';

const readData = () => {
  try {
    return JSON.parse(localStorage.getItem('conscienai_records') || '[]');
  } catch {
    return [];
  }
};

/* Clean and normalize AI-generated Markdown before rendering */
const formatAIText = (text) =>
  String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\\?<br\s*\/?>/gi, '\n')
    .replace(/\\([*_`#|>~])/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

function App() {
  const [page, setPage] = useState('overview');
  const [mobile, setMobile] = useState(false);

  const [records, setRecords] = useState(readData);

  const [participant, setParticipant] = useState('');
  const [consented, setConsented] = useState(false);
  const [consentedAt, setConsentedAt] = useState(null);
  const [answers, setAnswers] = useState([3, 3, 3, 3, 3]);
  const [screened, setScreened] = useState(false);

  const [condition, setCondition] = useState('modified');
  const [taskId, setTaskId] = useState('assignment');
  const [promptText, setPromptText] = useState(TASKS[0].prompt);
  const [started, setStarted] = useState(null);
  const [response, setResponse] = useState('');
  const [completed, setCompleted] = useState(false);

  const [rating, setRating] = useState(4);
  const [engagement, setEngagement] = useState(4);
  const [rapport, setRapport] = useState(4);
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');
  const [apiError, setApiError] = useState('');

  const [chatInput, setChatInput] = useState('');
  const [chatHistories, setChatHistories] = useState({
    original: [],
    modified: []
  });

  useEffect(() => {
    localStorage.setItem('conscienai_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    fetch('/api/health')
      .then(r => r.json())
      .then(d => setApiStatus(d.configured ? 'connected' : 'missing-key'))
      .catch(() => setApiStatus('offline'));
  }, []);

  const task = TASKS.find(t => t.id === taskId) || TASKS[0];

  const avg = answers.reduce((a, b) => a + b, 0) / answers.length;
  const high = avg >= 4;

  const startTask = () => {
    setStarted(Date.now());
    setCompleted(false);
    setResponse('');
  };

  const generate = async (
    selectedCondition = condition,
    messageOverride = promptText,
    chatMode = false
  ) => {
    const userMessage = (messageOverride || '').trim();

    if (!userMessage) {
      setApiError('Please type a message before sending.');
      return;
    }

    if (!started && !chatMode) {
      setStarted(Date.now());
    }

    setLoading(true);
    setApiError('');

    const previous = chatMode
      ? (chatHistories[selectedCondition] || [])
      : [];

    const conversation = [
      ...previous,
      { role: 'user', content: userMessage }
    ];

    if (chatMode) {
      setChatHistories(old => ({
        ...old,
        [selectedCondition]: conversation
      }));
      setChatInput('');
    } else {
      setResponse('');
    }

    try {
      const result = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          condition: selectedCondition,
          message: userMessage,
          messages: conversation
        })
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(
          data.error || 'The AI request could not be completed.'
        );
      }

      if (chatMode) {
        setChatHistories(old => ({
          ...old,
          [selectedCondition]: [
            ...conversation,
            { role: 'assistant', content: data.reply }
          ]
        }));
      } else {
        setResponse(data.reply);
      }

      setApiStatus('connected');
    } catch (err) {
      setApiError(
        err.message || 'Could not connect to the AI service.'
      );
      setApiStatus('offline');
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setChatHistories(old => ({
      ...old,
      [page]: []
    }));
    setChatInput('');
    setApiError('');
  };

  const save = () => {
    if (
      !participant.trim() ||
      !consented ||
      !started ||
      !response
    ) {
      alert(
        'Enter a participant code, provide consent, start the task and generate a response first.'
      );
      return;
    }

    const duration = Math.max(
      1,
      Math.round((Date.now() - started) / 1000)
    );

    const item = {
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()),
      participant: participant.trim(),
      consentedAt,
      condition,
      task: task.title,
      prompt: promptText.trim(),
      duration,
      completed,
      rating,
      engagement,
      rapport,
      notes,
      createdAt: new Date().toISOString(),
      screeningAverage: Number(avg.toFixed(2)),
      screeningGroup: high
        ? 'Higher self-reported planning preference'
        : 'Lower self-reported planning preference'
    };

    setRecords(old => [ ...old, item ]);
    setStarted(null);
    setResponse('');
    setNotes('');
    setPage('results');
  };

  const clearForm = () => {
    setStarted(null);
    setResponse('');
    setCompleted(false);
    setRating(4);
    setEngagement(4);
    setRapport(4);
    setNotes('');
  };

  const exportCSV = () => {
    if (!records.length) {
      alert('There are no experiment records to export yet.');
      return;
    }

    const cols = [
      'participant',
      'condition',
      'task',
      'duration',
      'completed',
      'rating',
      'engagement',
      'rapport',
      'screeningAverage',
      'screeningGroup',
      'createdAt',
      'notes'
    ];

    const esc = v =>
      '"' + String(v ?? '').replaceAll('"', '""') + '"';

    const csv = [
      cols.join(','),
      ...records.map(r =>
        cols.map(c => esc(r[c])).join(',')
      )
    ].join('\n');

    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv' })
    );
    a.download = 'conscienai-experiment-data.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const summary = useMemo(() => {
    const groups = ['original', 'modified'];

    return groups.map(g => {
      const arr = records.filter(r => r.condition === g);
      const n = arr.length;

      return {
        g,
        n,
        avgRating: n
          ? arr.reduce((s, r) => s + r.rating, 0) / n
          : 0,
        avgTime: n
          ? arr.reduce((s, r) => s + r.duration, 0) / n
          : 0,
        completion: n
          ? arr.filter(r => r.completed).length / n * 100
          : 0,
        engagement: n
          ? arr.reduce((s, r) => s + r.engagement, 0) / n
          : 0,
        rapport: n
          ? arr.reduce((s, r) => s + r.rapport, 0) / n
          : 0
      };
    });
  }, [records]);

  const nav = [
    ['overview', 'Overview', LayoutDashboard],
    ['original', 'Original interface', MessageSquare],
    ['modified', 'ConscienAI', Sparkles],
    ['experiment', 'Experiment', FlaskConical],
    ['results', 'Results dashboard', BarChart3]
  ];

  const go = p => {
    setPage(p);
    setMobile(false);
  };

  const side = (
    <>
      <div className="brand">
        <div className="brandmark">
          <Sparkles size={21} />
        </div>
        <div>
          <b>ConscienAI</b>
          <small>Personality-aware prototype</small>
        </div>
      </div>

      <div className="navlabel">WORKSPACE</div>

      {nav.map(([id, label, Icon]) => (
        <button
          key={id}
          className={'navitem ' + (page === id ? 'active' : '')}
          onClick={() => go(id)}
        >
          <Icon size={18} />
          <span>{label}</span>
        </button>
      ))}

      <div className="sidebar-note">
        <ShieldCheck size={17} />
        <div>
          <b>Research prototype</b>
          <p>
            {apiStatus === 'connected'
              ? 'Live Groq AI connected'
              : apiStatus === 'missing-key'
                ? 'Add Groq API key'
                : 'Checking AI connection'}
          </p>
        </div>
      </div>
    </>
  );

  return (
    <div className="app">
      <aside className={'sidebar ' + (mobile ? 'open' : '')}>
        {side}
      </aside>

      {mobile && (
        <div
          className="scrim"
          onClick={() => setMobile(false)}
        />
      )}

      <main className="main">
        <header className="topbar">
          <button
            className="iconbtn mobilemenu"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>

          <div>
            <span className="crumb">Workspace</span>
            <span className="slash">/</span>
            <b>{nav.find(n => n[0] === page)?.[1]}</b>
          </div>

          <div className="topright">
            <span
              className={
                'demo-pill ' +
                (apiStatus === 'connected' ? 'live' : '')
              }
            >
              <span />
              {apiStatus === 'connected'
                ? 'Live AI connected'
                : apiStatus === 'missing-key'
                  ? 'API key needed'
                  : apiStatus === 'checking'
                    ? 'Checking API'
                    : 'API offline'}
            </span>

            <button
              className="iconbtn"
              title="Reset current task"
              onClick={clearForm}
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </header>

        <div className="content">

          {page === 'overview' && (
            <>
              <div className="eyebrow">
                PERSONALITY-ADAPTED AI EXPERIMENT
              </div>

              <h1>A more organized way to work.</h1>

              <p className="lead">
                Explore how a conscientiousness-focused assistant
                interface changes the way people plan, complete
                and review tasks.
              </p>

              <div className="hero">
                <div>
                  <div className="hero-kicker">
                    TARGET PERSONALITY DIMENSION
                  </div>

                  <h2>Conscientiousness</h2>

                  <p>
                    Planning, organization, dependability, careful
                    work and goal completion.
                  </p>

                  <button
                    className="primary"
                    onClick={() => go('experiment')}
                  >
                    Start an experiment <span>→</span>
                  </button>
                </div>

                <div className="hero-art">
                  <div className="art-card">
                    <div className="art-top">
                      <span>MY TASK PLAN</span>
                      <span className="art-dot" />
                    </div>

                    <div className="art-line wide" />
                    <div className="art-line" />

                    <div className="art-check">
                      <CheckCircle2 /> Review task brief
                    </div>

                    <div className="art-check">
                      <CheckCircle2 /> Complete main steps
                    </div>

                    <div className="art-check muted">
                      <span /> Final quality check
                    </div>

                    <div className="art-progress">
                      <span />
                    </div>

                    <small>2 of 3 steps complete</small>
                  </div>
                </div>
              </div>

              <div className="statgrid">
                <div className="stat">
                  <span>Experiment records</span>
                  <b>{records.length}</b>
                  <small>Saved in this browser</small>
                </div>

                <div className="stat">
                  <span>Conditions</span>
                  <b>02</b>
                  <small>Original vs. modified</small>
                </div>

                <div className="stat">
                  <span>Target dimension</span>
                  <b>01</b>
                  <small>Conscientiousness</small>
                </div>
              </div>

              <div className="section-head">
                <div>
                  <h3>What is being compared?</h3>
                  <p>
                    The same task types are available in both
                    interface conditions.
                  </p>
                </div>
              </div>

              <div className="compare-grid">
                <div className="compare-card">
                  <div className="compare-icon neutral">
                    <MessageSquare />
                  </div>

                  <h3>Original interface</h3>

                  <p>
                    A simple chat layout with a direct,
                    general-purpose AI response.
                  </p>

                  <button
                    className="textbtn"
                    onClick={() => go('original')}
                  >
                    Explore original <span>→</span>
                  </button>
                </div>

                <div className="compare-card highlighted">
                  <div className="compare-icon purple">
                    <Sparkles />
                  </div>

                  <h3>ConscienAI interface</h3>

                  <p>
                    Structured steps, visible progress cues and
                    a completeness review.
                  </p>

                  <button
                    className="textbtn"
                    onClick={() => go('modified')}
                  >
                    Explore modified <span>→</span>
                  </button>
                </div>
              </div>

              <div className="notice">
                <ShieldCheck size={19} />
                <div>
                  <b>Important research note</b>
                  <p>
                    This prototype uses a live Groq model with
                    different system instructions for each
                    condition. The short screening questions
                    are illustrative only and are not a validated
                    Big Five personality assessment.
                  </p>
                </div>
              </div>
            </>
          )}

          {(page === 'original' || page === 'modified') && (
            <>
              <div className="eyebrow">AI CHAT</div>

              <div className="chat-page-heading">
                <div>
                  <h1>
                    {page === 'original'
                      ? 'AI Assistant'
                      : 'ConscienAI'}
                  </h1>

                  <p className="lead">
                    {page === 'original'
                      ? 'A simple, general-purpose AI chat experience.'
                      : 'The same chat experience with a conscientiousness-focused response style.'}
                  </p>
                </div>

                <span className="mode-chip">
                  {page === 'original'
                    ? 'Simple mode'
                    : 'ConscienAI mode'}
                </span>
              </div>

              <section className="chat-workspace">
                <div className="chat-head">
                  <div className="avatar">
                    {page === 'original' ? 'AI' : 'C'}
                  </div>

                  <div>
                    <b>
                      {page === 'original'
                        ? 'AI Assistant'
                        : 'ConscienAI Assistant'}
                    </b>

                    <small>
                      {page === 'original'
                        ? 'General-purpose assistant'
                        : 'Organized, step-by-step assistance'}
                    </small>
                  </div>

                  <span className="sample-tag">
                    {apiStatus === 'connected' ? 'LIVE AI' : 'DEMO'}
                  </span>

                  <button
                    className="outline chat-new"
                    onClick={clearChat}
                  >
                    New chat
                  </button>
                </div>

                <div className="chat-body">
                  {(chatHistories[page] || []).length === 0 &&
                    !loading && (
                      <div className="empty-chat">
                        <div className="empty-icon">
                          <Sparkles />
                        </div>

                        <h2>
                          {page === 'original'
                            ? 'What can I help with?'
                            : 'What would you like to work on?'}
                        </h2>

                        <p>
                          {page === 'original'
                            ? 'Ask a question, explore an idea, or get help with a task.'
                            : 'Share your task and get clear, organized guidance.'}
                        </p>

                        <div className="suggestion-row">
                          {[
                            'Help me plan an assignment',
                            'Explain a difficult topic',
                            'Create a study schedule'
                          ].map(x => (
                            <button
                              key={x}
                              onClick={() => setChatInput(x)}
                            >
                              {x}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                  {(chatHistories[page] || []).map((msg, i) => (
                    <div
                      key={i}
                      className={
                        'message ' +
                        (msg.role === 'user' ? 'usermsg' : 'botmsg')
                      }
                    >
                      {msg.role === 'assistant' && (
                        <div className="botlabel">
                          {page === 'original'
                            ? 'AI Assistant'
                            : 'ConscienAI'}
                        </div>
                      )}

                      {msg.role === 'assistant' ? (
                        <div className="markdown-content">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {formatAIText(msg.content)}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div className="user-message-content">
                          {msg.content}
                        </div>
                      )}
                    </div>
                  ))}

                  {loading && (
                    <div className="message botmsg">
                      <div className="botlabel">
                        {page === 'original'
                          ? 'AI Assistant'
                          : 'ConscienAI'}
                      </div>
                      <p className="typing">Thinking…</p>
                    </div>
                  )}
                </div>

                <div className="chat-composer">
                  <textarea
                    aria-label="Message"
                    className="chat-input"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        generate(page, chatInput, true);
                      }
                    }}
                    placeholder="Message the AI…"
                    rows="2"
                  />

                  <div className="composer-actions">
                    <div className="composer-hint">
                      {page === 'original'
                        ? 'Simple responses'
                        : 'Structured, conscientiousness-focused responses'}
                      {' · Enter to send · Shift + Enter for a new line'}
                    </div>

                    <button
                      className="send-round"
                      aria-label="Send message"
                      disabled={loading || !chatInput.trim()}
                      onClick={() => generate(page, chatInput, true)}
                    >
                      {loading ? '…' : '↑'}
                    </button>
                  </div>

                  {apiError && (
                    <p className="api-error">{apiError}</p>
                  )}
                </div>
              </section>

              <p className="chat-disclaimer">
                AI can make mistakes. Check important information.
              </p>
            </>
          )}

          {page === 'experiment' && (
            <>
              <div className="eyebrow">PARTICIPANT SESSION</div>

              <h1>Run an experiment session.</h1>

              <p className="lead">
                Record consent, a brief screening, task interaction
                and participant feedback. Use anonymous participant codes.
              </p>

              <div className="experiment-grid">
                <div className="form-card">

                  <div className="form-section">
                    <div className="stepnum">01</div>
                    <div className="form-title">
                      <h3>Participant and consent</h3>
                      <p>
                        Do not collect names, phone numbers or
                        other identifying details.
                      </p>
                    </div>
                  </div>

                  <label>Anonymous participant code</label>

                  <input
                    value={participant}
                    onChange={e => setParticipant(e.target.value)}
                    placeholder="e.g. P001"
                  />

                  <div className="consent-box">
                    <b>Participant information</b>
                    <p>{CONSENT}</p>

                    <label className="checkrow">
                      <input
                        type="checkbox"
                        checked={consented}
                        onChange={e => {
                          setConsented(e.target.checked);
                          setConsentedAt(
                            e.target.checked
                              ? new Date().toISOString()
                              : null
                          );
                        }}
                      />
                      I have read and agree to participate voluntarily.
                    </label>
                  </div>

                  <div className="form-section">
                    <div className="stepnum">02</div>
                    <div className="form-title">
                      <h3>Personality screening (demonstration)</h3>
                      <p>
                        Rate each statement from 1 (strongly disagree)
                        to 5 (strongly agree).
                      </p>
                    </div>
                  </div>

                  {QUESTIONS.map((q, i) => (
                    <div className="question" key={q}>
                      <b>{i + 1}. {q}</b>

                      <div className="scale">
                        {[1, 2, 3, 4, 5].map(v => (
                          <button
                            key={v}
                            className={
                              answers[i] === v ? 'selected' : ''
                            }
                            onClick={() => {
                              setAnswers(a =>
                                a.map((x, j) => j === i ? v : x)
                              );
                              setScreened(false);
                            }}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <button
                    className="outline"
                    onClick={() => setScreened(true)}
                  >
                    Calculate screening result
                  </button>

                  {screened && (
                    <div className="screen-result">
                      <b>
                        {high
                          ? 'Higher self-reported planning preference'
                          : 'Lower self-reported planning preference'}
                      </b>

                      <p>
                        Average response: {avg.toFixed(1)} / 5.
                        This is an experimental screening rule
                        created for this prototype, not a validated
                        personality diagnosis.
                      </p>
                    </div>
                  )}

                  <div className="form-section">
                    <div className="stepnum">03</div>
                    <div className="form-title">
                      <h3>Choose the test condition and task</h3>
                      <p>
                        For a fair comparison, participants should
                        try both conditions using comparable tasks.
                        Alternate the order across participants.
                      </p>
                    </div>
                  </div>

                  <label>Interface condition</label>

                  <select
                    value={condition}
                    onChange={e => {
                      setCondition(e.target.value);
                      clearForm();
                    }}
                  >
                    <option value="original">Original interface</option>
                    <option value="modified">Modified ConscienAI</option>
                  </select>

                  <label>Task</label>

                  <select
                    value={taskId}
                    onChange={e => {
                      const next = TASKS.find(
                        t => t.id === e.target.value
                      );
                      setTaskId(e.target.value);
                      setPromptText(next.prompt);
                      clearForm();
                    }}
                  >
                    {TASKS.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>

                  <div className="task-prompt">
                    <b>Task prompt (editable)</b>
                    <textarea
                      className="experiment-prompt"
                      value={promptText}
                      onChange={e => setPromptText(e.target.value)}
                      rows="3"
                      placeholder="Enter the participant's task prompt"
                    />
                  </div>

                  <div className="buttonrow">
                    <button
                      className="primary"
                      onClick={startTask}
                      disabled={!participant.trim() || !consented}
                    >
                      Start timed task
                    </button>

                    <span className="timer">
                      <Clock3 size={16} />
                      {started ? 'Timer running' : 'Not started'}
                    </span>
                  </div>

                  <button
                    className="outline full"
                    onClick={() => generate(condition)}
                    disabled={!started || loading}
                  >
                    {loading
                      ? 'Generating response…'
                      : 'Generate AI response'}
                  </button>

                  {apiError && (
                    <p className="api-error">{apiError}</p>
                  )}

                  {response && (
                    <div className="response-preview">
                      <b>AI response</b>
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {formatAIText(response)}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}

                  <div className="form-section">
                    <div className="stepnum">04</div>
                    <div className="form-title">
                      <h3>Participant feedback</h3>
                      <p>
                        Complete after the task response has been shown.
                      </p>
                    </div>
                  </div>

                  {[
                    ['Satisfaction', rating, setRating],
                    ['Engagement', engagement, setEngagement],
                    ['Perceived rapport / affiliation', rapport, setRapport]
                  ].map(([l, v, set]) => (
                    <div className="rating-row" key={l}>
                      <label>
                        {l} <span>({v}/5)</span>
                      </label>

                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={v}
                        onChange={e => set(Number(e.target.value))}
                      />
                    </div>
                  ))}

                  <label className="checkrow completion">
                    <input
                      type="checkbox"
                      checked={completed}
                      onChange={e => setCompleted(e.target.checked)}
                    />
                    I completed the task.
                  </label>

                  <label>Optional comments</label>

                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="What worked well or could be improved?"
                    rows="3"
                  />

                  <button
                    className="primary full"
                    onClick={save}
                    disabled={!started || !response}
                  >
                    Save session data
                  </button>

                  <p className="smallnote">
                    Data is stored in this browser only. Export a CSV
                    backup from the Results page.
                  </p>
                </div>

                <aside className="guide-card">
                  <h3>Experiment guidance</h3>

                  <div className="guide-item">
                    <span>1</span>
                    <p>
                      Explain the study and obtain voluntary consent
                      before starting.
                    </p>
                  </div>

                  <div className="guide-item">
                    <span>2</span>
                    <p>
                      Use participant codes rather than personal identifiers.
                    </p>
                  </div>

                  <div className="guide-item">
                    <span>3</span>
                    <p>
                      Have participants test both conditions, preferably
                      alternating order (AB / BA).
                    </p>
                  </div>

                  <div className="guide-item">
                    <span>4</span>
                    <p>
                      Use comparable tasks and the same task instructions
                      in both conditions.
                    </p>
                  </div>

                  <div className="guide-item">
                    <span>5</span>
                    <p>
                      Do not enter fictional data. Analyse only real sessions.
                    </p>
                  </div>

                  <div className="notice compact">
                    <ShieldCheck size={17} />
                    <p>
                      Obtain your instructor's approval for the participant
                      procedure and screening questions before collecting
                      class data.
                    </p>
                  </div>
                </aside>
              </div>
            </>
          )}

          {page === 'results' && (
            <>
              <div className="eyebrow">EXPERIMENT ANALYSIS</div>

              <div className="results-title">
                <div>
                  <h1>Results dashboard</h1>
                  <p className="lead">
                    Descriptive comparison of the records saved in this browser.
                  </p>
                </div>

                <button className="outline" onClick={exportCSV}>
                  <Download size={16} /> Export CSV
                </button>
              </div>

              <div className="statgrid results-stats">
                <div className="stat">
                  <span>Total sessions</span>
                  <b>{records.length}</b>
                  <small>All saved records</small>
                </div>

                <div className="stat">
                  <span>Participants</span>
                  <b>
                    {new Set(records.map(r => r.participant)).size}
                  </b>
                  <small>Unique participant codes</small>
                </div>

                <div className="stat">
                  <span>Completed tasks</span>
                  <b>
                    {records.length
                      ? Math.round(
                          records.filter(r => r.completed).length /
                          records.length * 100
                        )
                      : 0}%
                  </b>
                  <small>Across both conditions</small>
                </div>
              </div>

              <div className="table-card">
                <div className="table-head">
                  <div>
                    <h3>Condition comparison</h3>
                    <p>
                      Average ratings use a 1–5 scale. Time is shown in seconds.
                    </p>
                  </div>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Measure</th>
                        <th>Original</th>
                        <th>ConscienAI</th>
                      </tr>
                    </thead>

                    <tbody>
                      {[
                        ['Sessions', summary[0].n, summary[1].n],
                        ['Average satisfaction', summary[0].avgRating.toFixed(2), summary[1].avgRating.toFixed(2)],
                        ['Average engagement', summary[0].engagement.toFixed(2), summary[1].engagement.toFixed(2)],
                        ['Average rapport', summary[0].rapport.toFixed(2), summary[1].rapport.toFixed(2)],
                        ['Average time (seconds)', summary[0].avgTime.toFixed(0), summary[1].avgTime.toFixed(0)],
                        ['Task completion', summary[0].completion.toFixed(0) + '%', summary[1].completion.toFixed(0) + '%']
                      ].map(row => (
                        <tr key={row[0]}>
                          {row.map((v, i) =>
                            i === 0
                              ? <td key={i}><b>{v}</b></td>
                              : <td key={i}>{v}</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {!records.length && (
                  <div className="empty-state">
                    <BarChart3 size={28} />
                    <b>No experiment data yet</b>
                    <p>
                      Complete one or more sessions to populate this comparison.
                    </p>
                    <button
                      className="primary"
                      onClick={() => go('experiment')}
                    >
                      Go to experiment
                    </button>
                  </div>
                )}
              </div>

              <div className="table-card records-card">
                <div className="table-head">
                  <div>
                    <h3>Session records</h3>
                    <p>Stored locally on this device.</p>
                  </div>

                  <button
                    className="textbtn danger"
                    onClick={() => {
                      if (
                        confirm('Delete all locally saved experiment records?')
                      ) {
                        setRecords([]);
                      }
                    }}
                  >
                    Clear all records
                  </button>
                </div>

                {records.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Participant</th>
                          <th>Condition</th>
                          <th>Task</th>
                          <th>Time</th>
                          <th>Done</th>
                          <th>Satisfaction</th>
                        </tr>
                      </thead>

                      <tbody>
                        {records.map(r => (
                          <tr key={r.id}>
                            <td>{r.participant}</td>
                            <td>
                              <span className={'condition-tag ' + r.condition}>
                                {r.condition === 'modified'
                                  ? 'ConscienAI'
                                  : 'Original'}
                              </span>
                            </td>
                            <td>{r.task}</td>
                            <td>{r.duration}s</td>
                            <td>{r.completed ? 'Yes' : 'No'}</td>
                            <td>{r.rating}/5</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="empty-records">No saved sessions yet.</p>
                )}
              </div>

              <div className="notice">
                <ShieldCheck size={19} />
                <div>
                  <b>Interpret results carefully</b>
                  <p>
                    These are descriptive summaries, not proof of statistical
                    significance. Collect enough real participants, document
                    your method and discuss limitations. The prototype's
                    screening questions are not a validated Big Five inventory.
                  </p>
                </div>
              </div>
            </>
          )}

          <footer>
            ConscienAI · University project prototype ·
            {' '}
            {apiStatus === 'connected'
              ? 'Groq API connected'
              : 'AI connection not active'}
          </footer>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
