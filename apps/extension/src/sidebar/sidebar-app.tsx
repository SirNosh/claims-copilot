import { useMemo, useReducer, useState } from 'react';
import type { FormEvent } from 'react';
import type { Citation, DomPayload, StreamEvent } from '@smtg/shared';
import { publicConfig } from '../config/public-config';

const missingPolicyMessage = "I can't tell which policy this form belongs to - please reach out to support";
const retrievalFailureMessage = "I couldn't retrieve that - please rephrase or contact support.";

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: Citation[];
  tone?: 'normal' | 'failure';
};

type ChatState = {
  messages: ChatMessage[];
  progress: string | null;
  blockingMessage: string | null;
};

type ChatAction =
  | { type: 'user_message'; id: string; text: string }
  | { type: 'status'; message: string }
  | { type: 'assistant_message'; id: string; text: string; citations: Citation[] }
  | { type: 'failure'; id: string; text: string }
  | { type: 'blocked'; message: string }
  | { type: 'clear_block' }
  | { type: 'done' };

const initialState: ChatState = {
  messages: [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask a policy question while viewing a supported claim form. I will use the current form context only as reference data.',
      citations: [],
    },
  ],
  progress: null,
  blockingMessage: null,
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'user_message':
      return {
        ...state,
        messages: [...state.messages, { id: action.id, role: 'user', text: action.text }],
      };
    case 'status':
      return { ...state, progress: action.message };
    case 'assistant_message':
      return {
        ...state,
        progress: null,
        messages: [
          ...state.messages,
          { id: action.id, role: 'assistant', text: action.text, citations: action.citations },
        ],
      };
    case 'failure':
      return {
        ...state,
        progress: null,
        messages: [...state.messages, { id: action.id, role: 'assistant', text: action.text, tone: 'failure' }],
      };
    case 'blocked':
      return { ...state, progress: null, blockingMessage: action.message };
    case 'clear_block':
      return { ...state, blockingMessage: null };
    case 'done':
      return { ...state, progress: null };
    default:
      return state;
  }
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function isLocalDemoClaimUrl(url: string | undefined): boolean {
  if (!url) return false;

  try {
    const parsedUrl = new URL(url);
    const backendUrl = new URL(publicConfig.backendOrigin);
    return parsedUrl.origin === backendUrl.origin && parsedUrl.pathname === '/demo-claim';
  } catch {
    return false;
  }
}

function localDemoPayload(): DomPayload {
  return {
    form_type: 'auto_claim',
    policy_id: 'POL-DEMO-100',
    form_fields: [
      { name: 'policy_number', label: 'Policy number', required: true, value_present: true },
      { name: 'claimant_name', label: 'Claimant name', required: true, value_present: true },
      { name: 'loss_date', label: 'Loss date', required: true, value_present: true },
      { name: 'loss_type', label: 'Loss type', required: true, value_present: true },
      { name: 'claim_notes', label: 'Claim notes', required: false, value_present: true },
    ],
    current_field_values: {
      policy_number: 'POL-DEMO-100',
      claimant_name: 'Morgan Lee',
      loss_date: '2026-05-11',
      loss_type: 'Rental vehicle needed after covered collision',
      claim_notes: 'The insured vehicle is unavailable while repairs are pending.',
    },
  };
}

async function extractActiveTabPayload(): Promise<DomPayload> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    throw new Error('No active tab available.');
  }

  try {
    return await browser.tabs.sendMessage(tab.id, { type: 'smtg:get-dom-payload' }) as DomPayload;
  } catch (error) {
    if (isLocalDemoClaimUrl(tab.url)) {
      return localDemoPayload();
    }

    throw error;
  }
}

async function readStream(response: Response, onEvent: (event: StreamEvent) => void): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response stream returned.');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const line = frame.split('\n').find((item) => item.startsWith('data: '));
      if (!line) continue;
      onEvent(JSON.parse(line.slice(6)) as StreamEvent);
    }
  }
}

export function SidebarApp() {
  const sessionId = useMemo(() => crypto.randomUUID(), []);
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const [question, setQuestion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedCitation, setExpandedCitation] = useState<string | null>(null);

  const statusMessage = state.blockingMessage
    ? 'Policy identity missing'
    : state.progress ?? 'Ready for scoped policy questions.';
  const composerDisabled = isSubmitting || state.blockingMessage !== null;

  async function submitQuestion(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const message = question.trim();
    if (!message || composerDisabled) return;

    const clientTurnId = newId('turn');
    const requestId = newId('req');
    dispatch({ type: 'user_message', id: clientTurnId, text: message });
    setQuestion('');
    setIsSubmitting(true);

    try {
      const domPayload = await extractActiveTabPayload();

      if (!domPayload.policy_id) {
        dispatch({ type: 'blocked', message: missingPolicyMessage });
        return;
      }

      dispatch({ type: 'clear_block' });
      const response = await fetch(`${publicConfig.backendOrigin}/api/chat/turn`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          request_id: requestId,
          session_id: sessionId,
          client_turn_id: clientTurnId,
          message,
          dom_payload: domPayload,
        }),
      });

      const citations: Citation[] = [];

      await readStream(response, (streamEvent) => {
        if (streamEvent.type === 'status') {
          dispatch({ type: 'status', message: streamEvent.payload.message });
          return;
        }

        if (streamEvent.type === 'citation') {
          citations.push(streamEvent.payload);
          return;
        }

        if (streamEvent.type === 'final') {
          dispatch({
            type: 'assistant_message',
            id: newId('assistant'),
            text: streamEvent.payload.message,
            citations: streamEvent.payload.citations,
          });
          return;
        }

        if (streamEvent.type === 'failure') {
          dispatch({ type: 'failure', id: newId('failure'), text: retrievalFailureMessage });
          return;
        }

        if (streamEvent.type === 'done') {
          dispatch({ type: 'done' });
        }
      });
    } catch {
      dispatch({ type: 'blocked', message: missingPolicyMessage });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function recheckContext(): Promise<void> {
    try {
      const domPayload = await extractActiveTabPayload();
      if (domPayload.policy_id) {
        dispatch({ type: 'clear_block' });
      }
    } catch {
      dispatch({ type: 'blocked', message: missingPolicyMessage });
    }
  }

  return (
    <main className="sidebar-shell" aria-label="SMTG claim copilot">
      <header className="sidebar-header">
        <div className="header-title-block">
          <h1>SMTG Claim Copilot</h1>
          <p>{statusMessage}</p>
        </div>
        <span className="build-pill">v{publicConfig.extensionBuildVersion}</span>
      </header>

      <section className="transcript" aria-label="Conversation transcript">
        {state.blockingMessage ? (
          <article className="blocking-state" aria-live="polite">
            <h2>Policy not detected</h2>
            <p>{state.blockingMessage}</p>
            <button type="button" onClick={recheckContext}>Check form again</button>
          </article>
        ) : null}

        {state.messages.map((message) => (
          <article
            key={message.id}
            className={[
              'message',
              message.role === 'user' ? 'message-user' : 'message-assistant',
              message.tone === 'failure' ? 'message-failure' : '',
            ].join(' ')}
          >
            <p>{message.text}</p>
            {message.citations?.length ? (
              <div className="citation-row" aria-label="Citations">
                {message.citations.map((citation) => {
                  const citationKey = `${message.id}-${citation.chunk_id}`;
                  const isExpanded = expandedCitation === citationKey;

                  return (
                    <div className="citation-item" key={citationKey}>
                      <button
                        className="citation-chip"
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedCitation(isExpanded ? null : citationKey)}
                      >
                        {citation.section_id}
                      </button>
                      {isExpanded ? (
                        <div className="citation-panel">
                          <div>
                            <strong>{citation.source_title}</strong>
                            <span>{citation.section_id}</span>
                          </div>
                          <p>{citation.snippet}</p>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </article>
        ))}

        {state.progress ? (
          <div className="progress-row" role="status" aria-live="polite">
            {state.progress}
          </div>
        ) : null}
      </section>

      <aside className="disclaimer" aria-label="Safety disclaimer">
        <strong>Informational only.</strong>
        <span> The policy document controls. Review cited source text before filing or acting.</span>
      </aside>

      <form className="composer" aria-label="Ask a policy question" onSubmit={submitQuestion}>
        <label htmlFor="question">Question</label>
        <div className="composer-row">
          <textarea
            id="question"
            name="question"
            placeholder={state.blockingMessage ?? 'Ask about policy coverage...'}
            rows={2}
            value={question}
            disabled={composerDisabled}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.currentTarget.form?.requestSubmit();
                event.preventDefault();
              }
            }}
          />
          <button type="submit" aria-label="Send question" disabled={composerDisabled || !question.trim()}>
            Send
          </button>
        </div>
        <p className="config-note">
          {state.blockingMessage ? 'Composer disabled until policy identity is detected.' : `Backend: ${publicConfig.backendOrigin}`}
        </p>
      </form>
    </main>
  );
}
