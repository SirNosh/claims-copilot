import type { Citation } from '@smtg/shared';
import { backendEnv } from '../config/env.js';
import { retrievePolicy, type RetrievalResult } from '../retrieval/local-policy-corpus.js';

type GenerateAnswerInput = {
  question: string;
  policyId: string;
};

export type GenerateAnswerResult = {
  text: string;
  citations: Citation[];
  model: string;
  used_model: boolean;
  tool_called: boolean;
  tool_query: string;
  query_terms: string[];
  returned_chunk_ids: string[];
  selected_chunk_ids: string[];
  corpus_index_version: string;
  fallback_reason?: string;
};

type OpenRouterMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content?: string | null;
  tool_call_id?: string;
  name?: string;
  tool_calls?: ToolCall[];
};

type ToolCall = {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
};

type OpenRouterResponse = {
  choices?: Array<{
    message?: {
      content?: string;
      tool_calls?: ToolCall[];
    };
  }>;
};

type RetrievePolicyToolArgs = {
  query?: string;
  policy_id?: string;
};

type RetrievalToolPayload = {
  found: boolean;
  prose?: string;
  citations: Citation[];
  query_terms: string[];
  returned_chunk_ids: string[];
  selected_chunk_ids: string[];
  corpus_index_version: string;
  server_policy_id_used: string;
  model_requested_policy_id?: string;
};

const emptyRetrievalMetadata = {
  query_terms: [],
  returned_chunk_ids: [],
  selected_chunk_ids: [],
  corpus_index_version: 'not_used',
};

const retrievePolicyTool = {
  type: 'function',
  function: {
    name: 'retrieve_policy',
    description:
      'Search the local mock policy corpus for cited policy text. Use it for policy, coverage, limit, exclusion, duty, deductible, rental, towing, or claim-handling questions. Do not use it for greetings, meta questions, or questions about the assistant/system.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: 'A self-contained policy search query rewritten from the user question.',
        },
        policy_id: {
          type: 'string',
          description:
            'The policy identifier from the claim form context. The server will ignore unsafe overrides and enforce the active form policy.',
        },
      },
      required: ['query', 'policy_id'],
    },
  },
} as const;

function systemPrompt(model: string): string {
  return [
    'You are SMTG Claim Copilot, a local MVP assistant embedded in a claim form side panel.',
    `Runtime model: ${model}.`,
    'The current claim form has a detected policy ID. Treat that policy ID as the only policy identity in scope.',
    'You have one backend tool: retrieve_policy(query, policy_id). It searches the local mock policy corpus and returns cited snippets for the active policy.',
    'Mandatory tool-use rule: if the user asks anything related to a policy, claim, claim form, claim facts, coverage, eligibility, reimbursement, payment, limits, exclusions, deductibles, duties after loss, rental, towing, repairs, replacement, loss type, filing, or what should happen on this claim, you must call retrieve_policy before answering.',
    'When in doubt about whether a message is policy-related or claim-related, call retrieve_policy.',
    'Only skip retrieve_policy for pure greetings, pure meta questions about the assistant/model/system, or ordinary conversational clarification with no policy, claim, or reimbursement content. Answer those directly and briefly.',
    `If asked what model you are using, say the runtime model is ${model}.`,
    'Safety rails: answers are informational only; the policy document controls; do not guarantee coverage; do not adjudicate the claim; do not tell the user whether they should, may, or can file a claim; do not recommend claim form field values; do not invent source text or citations.',
    'When tool results are provided, answer only from the returned snippets and mention that cited policy text should be reviewed before filing or acting.',
    'For policy answers, do not begin with yes or no. Start with cautious wording like "I found this in the policy".',
    'If the retrieved text does not answer the question, say that the policy text found does not answer it.',
  ].join(' ');
}

function userPrompt(input: GenerateAnswerInput): string {
  return [`Active policy_id: ${input.policyId}`, `User message: ${input.question}`].join('\n\n');
}

function cleanModelAnswer(text: string): string {
  return text
    .replace(/\bthepolicy\b/gi, 'the policy')
    .replace(/\bifound\b/gi, 'I found')
    .replace(/\busingthe\b/gi, 'using the')
    .replace(/\bthisin\b/gi, 'this in')
    .replace(/\bSMTGClaim\b/g, 'SMTG Claim')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateToolAnswer(text: string): string | null {
  if (!text) return 'empty_model_tool_answer';
  if (!/[.!?]$/.test(text)) return 'answer_appears_truncated';
  if (/^(yes|no)([\s.!,]|$)/i.test(text)) return 'answer_starts_with_coverage_decision';
  if (/\byou\s+(should|may|can)\s+file\b/i.test(text)) return 'answer_recommends_filing_action';
  return null;
}

function parseToolArgs(rawArgs: string): RetrievePolicyToolArgs {
  try {
    return JSON.parse(rawArgs) as RetrievePolicyToolArgs;
  } catch {
    return {};
  }
}

async function callOpenRouter(body: unknown): Promise<OpenRouterResponse> {
  const response = await fetch(`${backendEnv.openRouterBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${backendEnv.openRouterApiKey}`,
      'content-type': 'application/json',
      'http-referer': 'http://localhost:3000',
      'x-title': 'smtg local MVP',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`OpenRouter request failed with ${response.status}${errorText ? `: ${errorText}` : ''}`);
  }

  return (await response.json()) as OpenRouterResponse;
}

function retrievalPayload(
  input: GenerateAnswerInput,
  retrieval: RetrievalResult | null,
  modelRequestedPolicyId?: string,
): RetrievalToolPayload {
  if (!retrieval) {
    const payload: RetrievalToolPayload = {
      found: false,
      citations: [],
      query_terms: [],
      returned_chunk_ids: [],
      selected_chunk_ids: [],
      corpus_index_version: 'mock-policy-corpus',
      server_policy_id_used: input.policyId,
    };
    if (modelRequestedPolicyId) payload.model_requested_policy_id = modelRequestedPolicyId;
    return payload;
  }

  const payload: RetrievalToolPayload = {
    found: true,
    prose: retrieval.prose,
    citations: retrieval.citations,
    query_terms: retrieval.query_terms,
    returned_chunk_ids: retrieval.returned_chunk_ids,
    selected_chunk_ids: retrieval.selected_chunk_ids,
    corpus_index_version: retrieval.corpus_index_version,
    server_policy_id_used: input.policyId,
  };
  if (modelRequestedPolicyId) payload.model_requested_policy_id = modelRequestedPolicyId;
  return payload;
}

function fallbackFromRetrieval(
  input: GenerateAnswerInput,
  retrieval: RetrievalResult | null,
  toolQuery: string,
  fallbackReason: string,
  toolCalled: boolean,
): GenerateAnswerResult {
  if (!retrieval) {
    return {
      text: 'The policy text I found does not answer that. Review the policy document or contact support before filing or acting on the claim.',
      citations: [],
      model: backendEnv.openRouterModel,
      used_model: false,
      tool_called: toolCalled,
      tool_query: toolQuery,
      query_terms: [],
      returned_chunk_ids: [],
      selected_chunk_ids: [],
      corpus_index_version: 'mock-policy-corpus',
      fallback_reason: fallbackReason,
    };
  }

  return {
    text: retrieval.prose,
    citations: retrieval.citations,
    model: backendEnv.openRouterModel,
    used_model: false,
    tool_called: toolCalled,
    tool_query: toolQuery || input.question,
    query_terms: retrieval.query_terms,
    returned_chunk_ids: retrieval.returned_chunk_ids,
    selected_chunk_ids: retrieval.selected_chunk_ids,
    corpus_index_version: retrieval.corpus_index_version,
    fallback_reason: fallbackReason,
  };
}

async function composeToolAnswer(
  input: GenerateAnswerInput,
  model: string,
  firstAssistantMessage: OpenRouterMessage,
  toolCall: ToolCall,
  toolPayload: RetrievalToolPayload,
): Promise<string> {
  const finalResponse = await callOpenRouter({
    model,
    temperature: 0.1,
    max_tokens: 450,
    messages: [
      { role: 'system', content: systemPrompt(model) },
      { role: 'user', content: userPrompt(input) },
      firstAssistantMessage,
      {
        role: 'tool',
        tool_call_id: toolCall.id,
        name: 'retrieve_policy',
        content: JSON.stringify(toolPayload),
      },
    ],
  });

  return cleanModelAnswer(finalResponse.choices?.[0]?.message?.content ?? '');
}

export async function generatePolicyAnswer(input: GenerateAnswerInput): Promise<GenerateAnswerResult> {
  const model = backendEnv.openRouterModel;

  if (!backendEnv.openRouterApiKey) {
    const retrieval = retrievePolicy(input.question, input.policyId);
    return fallbackFromRetrieval(input, retrieval, input.question, 'missing_openrouter_api_key', true);
  }

  const firstResponse = await callOpenRouter({
    model,
    temperature: 0.1,
    max_tokens: 650,
    messages: [
      { role: 'system', content: systemPrompt(model) },
      { role: 'user', content: userPrompt(input) },
    ],
    tools: [retrievePolicyTool],
  });

  const firstMessage = firstResponse.choices?.[0]?.message;
  if (!firstMessage) {
    throw new Error('OpenRouter response did not include a message.');
  }

  const toolCall = firstMessage.tool_calls?.find((call) => call.function.name === 'retrieve_policy');
  if (!toolCall) {
    const text = cleanModelAnswer(firstMessage.content ?? '');
    if (!text) {
      throw new Error('OpenRouter response did not include content or a retrieve_policy tool call.');
    }

    return {
      text,
      citations: [],
      model,
      used_model: true,
      tool_called: false,
      tool_query: '',
      ...emptyRetrievalMetadata,
    };
  }

  const toolArgs = parseToolArgs(toolCall.function.arguments);
  const toolQuery = toolArgs.query?.trim() || input.question;
  const retrieval = retrievePolicy(toolQuery, input.policyId);
  const toolPayload = retrievalPayload(input, retrieval, toolArgs.policy_id);
  const firstAssistantMessage: OpenRouterMessage = {
    role: 'assistant',
    content: firstMessage.content ?? null,
    tool_calls: [toolCall],
  };

  const text = await composeToolAnswer(input, model, firstAssistantMessage, toolCall, toolPayload);
  const fallbackReason = validateToolAnswer(text);
  if (fallbackReason) {
    return fallbackFromRetrieval(input, retrieval, toolQuery, fallbackReason, true);
  }

  return {
    text,
    citations: retrieval?.citations ?? [],
    model,
    used_model: true,
    tool_called: true,
    tool_query: toolQuery,
    query_terms: retrieval?.query_terms ?? [],
    returned_chunk_ids: retrieval?.returned_chunk_ids ?? [],
    selected_chunk_ids: retrieval?.selected_chunk_ids ?? [],
    corpus_index_version: retrieval?.corpus_index_version ?? 'mock-policy-corpus',
  };
}
