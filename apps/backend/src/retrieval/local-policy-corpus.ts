import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Citation } from '@smtg/shared';

type PolicyChunk = {
  chunk_id: string;
  section_id: string;
  keywords: string[];
  text: string;
};

type MockPolicy = {
  policy_id: string;
  doc_id: string;
  source_title: string;
  chunks: PolicyChunk[];
};

type MockCorpus = {
  corpus_index_version: string;
  policies: MockPolicy[];
};

type ScoredChunk = {
  policy: MockPolicy;
  chunk: PolicyChunk;
  score: number;
};

export type RetrievalResult = {
  prose: string;
  citations: Citation[];
  query_terms: string[];
  returned_chunk_ids: string[];
  selected_chunk_ids: string[];
  corpus_index_version: string;
};

const stopWords = new Set([
  'a',
  'about',
  'an',
  'and',
  'apply',
  'are',
  'can',
  'does',
  'for',
  'i',
  'if',
  'in',
  'is',
  'it',
  'my',
  'of',
  'on',
  'or',
  'the',
  'this',
  'to',
  'what',
  'when',
]);

const expansions: Record<string, string[]> = {
  car: ['auto', 'vehicle'],
  coverage: ['covered', 'loss'],
  crash: ['collision', 'accident'],
  deductible: ['deductible', 'declarations'],
  rental: ['reimbursement', 'temporary', 'transportation'],
  repair: ['replacement', 'unavailable'],
  tow: ['towing', 'roadside'],
  towing: ['roadside', 'disablement'],
};

let cachedCorpus: MockCorpus | null = null;

function corpusPath(): string {
  return resolve(process.cwd(), '../../data/mock-policies.json');
}

function loadCorpus(): MockCorpus {
  if (cachedCorpus) return cachedCorpus;

  cachedCorpus = JSON.parse(readFileSync(corpusPath(), 'utf8')) as MockCorpus;
  return cachedCorpus;
}

function tokenize(input: string): string[] {
  const baseTerms = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .map((term) => term.trim())
    .filter((term) => term.length > 1 && !stopWords.has(term));

  const expandedTerms = baseTerms.flatMap((term) => [term, ...(expansions[term] ?? [])]);
  return [...new Set(expandedTerms)];
}

function scoreChunk(chunk: PolicyChunk, terms: string[]): number {
  const section = chunk.section_id.toLowerCase();
  const keywords = chunk.keywords.join(' ').toLowerCase();
  const text = chunk.text.toLowerCase();

  return terms.reduce((score, term) => {
    let nextScore = score;
    if (section.includes(term)) nextScore += 4;
    if (keywords.includes(term)) nextScore += 3;
    if (text.includes(term)) nextScore += 1;
    return nextScore;
  }, 0);
}

function sentenceLead(text: string): string {
  return text.split(/(?<=\.)\s+/).slice(0, 2).join(' ');
}

export function retrievePolicy(query: string, policyId: string): RetrievalResult | null {
  const corpus = loadCorpus();
  const policy = corpus.policies.find((item) => item.policy_id === policyId);
  if (!policy) return null;

  const queryTerms = tokenize(query);
  const scored = policy.chunks
    .map((chunk): ScoredChunk => ({ policy, chunk, score: scoreChunk(chunk, queryTerms) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.chunk.chunk_id.localeCompare(b.chunk.chunk_id));

  const topScore = scored[0]?.score ?? 0;
  const selected = scored.filter((item) => item.score >= Math.max(2, topScore * 0.5)).slice(0, 2);
  if (!selected.length) return null;

  const citations = selected.map(({ policy: selectedPolicy, chunk }) => ({
    doc_id: selectedPolicy.doc_id,
    chunk_id: chunk.chunk_id,
    source_title: selectedPolicy.source_title,
    section_id: chunk.section_id,
    snippet: sentenceLead(chunk.text),
  }));

  const sectionList = citations.map((citation) => citation.section_id).join(' and ');
  const prose = `I found relevant text in ${policy.source_title}, ${sectionList}. ${citations
    .map((citation) => citation.snippet)
    .join(' ')} Review the cited policy text before filing or acting on the claim.`;

  return {
    prose,
    citations,
    query_terms: queryTerms,
    returned_chunk_ids: scored.map((item) => item.chunk.chunk_id),
    selected_chunk_ids: selected.map((item) => item.chunk.chunk_id),
    corpus_index_version: corpus.corpus_index_version,
  };
}
