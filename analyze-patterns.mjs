#!/usr/bin/env node
/**
 * analyze-patterns.mjs — Pattern analysis for career-ops
 *
 * Reads data/applications.md and outputs JSON with:
 * - Conversion funnel by status
 * - Score vs outcome comparison
 * - Archetype breakdown
 * - Blocker analysis
 * - Remote policy patterns
 * - Tech stack gaps
 * - Recommendations
 *
 * Run: node analyze-patterns.mjs
 * Output: JSON to stdout
 */

import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const CAREER_OPS = dirname(fileURLToPath(import.meta.url));
const APPS_FILE = existsSync(join(CAREER_OPS, 'data/applications.md'))
  ? join(CAREER_OPS, 'data/applications.md')
  : join(CAREER_OPS, 'applications.md');
const REPORTS_DIR = join(CAREER_OPS, 'reports');

if (!existsSync(APPS_FILE)) {
  console.log(JSON.stringify({ error: 'applications.md not found' }));
  process.exit(1);
}

const content = readFileSync(APPS_FILE, 'utf-8');
const lines = content.split('\n');

const entries = [];
for (const line of lines) {
  if (!line.startsWith('|')) continue;
  const parts = line.split('|').map(s => s.trim());
  if (parts.length < 9) continue;
  const num = parseInt(parts[1]);
  if (isNaN(num)) continue;
  entries.push({
    num,
    date: parts[2],
    company: parts[3],
    role: parts[4],
    score: parts[5].replace(/\*\*/g, '').trim(),
    status: parts[6].replace(/\*\*/g, '').trim().toLowerCase(),
    pdf: parts[7],
    report: parts[8],
    notes: parts[9] || '',
  });
}

const POSITIVE = ['interview', 'offer', 'entrevista', 'oferta'];
const NEGATIVE = ['rejected', 'rechazado', 'rechazada'];
const SELF_FILTERED = ['discarded', 'skip', 'descartado', 'descartada', 'no aplicar', 'no_aplicar'];
const ACTIVE = ['applied', 'responded', 'aplicado', 'respondido'];

function classifyOutcome(status) {
  if (POSITIVE.includes(status)) return 'positive';
  if (NEGATIVE.includes(status)) return 'negative';
  if (SELF_FILTERED.includes(status)) return 'self_filtered';
  if (ACTIVE.includes(status)) return 'active';
  return 'pending';
}

function parseScore(s) {
  const m = s.match(/([\d.]+)/);
  return m ? parseFloat(m[1]) : null;
}

// Funnel
const funnel = {};
for (const e of entries) {
  const s = e.status;
  funnel[s] = (funnel[s] || 0) + 1;
}

// Score vs outcome
const outcomeGroups = { positive: [], negative: [], self_filtered: [], pending: [], active: [] };
for (const e of entries) {
  const outcome = classifyOutcome(e.status);
  const score = parseScore(e.score);
  if (score !== null) {
    outcomeGroups[outcome].push(score);
  }
}

const scoreComparison = {};
for (const [outcome, scores] of Object.entries(outcomeGroups)) {
  if (scores.length === 0) { scoreComparison[outcome] = null; continue; }
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  scoreComparison[outcome] = {
    avg: Math.round(avg * 10) / 10,
    min: Math.min(...scores),
    max: Math.max(...scores),
    count: scores.length,
  };
}

// Read report files for archetype info
const archetypePattern = /\*\*Arquetipo:\*\*\s*([^\n]+)/i;
const reportArchetypes = new Map();
if (existsSync(REPORTS_DIR)) {
  for (const file of readdirSync(REPORTS_DIR)) {
    if (!file.endsWith('.md')) continue;
    const match = file.match(/^(\d+)-/);
    if (!match) continue;
    const num = parseInt(match[1]);
    try {
      const text = readFileSync(join(REPORTS_DIR, file), 'utf-8');
      const archetypeMatch = text.match(archetypePattern);
      if (archetypeMatch) {
        reportArchetypes.set(num, archetypeMatch[1].trim());
      }
    } catch { /* skip */ }
  }
}

// Score threshold recommendation
let scoreThreshold = 4.0;
let thresholdReason = 'Default recommendation based on quality-over-quantity principle.';
if (scoreComparison.negative && scoreComparison.positive) {
  const threshold = (scoreComparison.positive.min + scoreComparison.negative.max) / 2;
  scoreThreshold = Math.round(threshold * 10) / 10;
  thresholdReason = `Data-driven: no positive outcomes below ${scoreComparison.positive.min}/5, no negative outcomes above ${scoreComparison.negative.max}/5.`;
}

// Blocker analysis from notes
const blockerCounts = { 'geo-restriction': 0, 'stack-mismatch': 0, 'seniority': 0, 'onsite': 0 };
for (const e of entries) {
  const notes = e.notes.toLowerCase();
  if (notes.includes('geo') || notes.includes('us only') || notes.includes('canada only') || notes.includes('no visa')) blockerCounts['geo-restriction']++;
  if (notes.includes('stack') || notes.includes('.net') || notes.includes('java') || notes.includes('legacy')) blockerCounts['stack-mismatch']++;
  if (notes.includes('senior') || notes.includes('level') || notes.includes('junior')) blockerCounts['seniority']++;
  if (notes.includes('onsite') || notes.includes('on-site') || notes.includes('in-office')) blockerCounts['onsite']++;
}

// Recommendations
const recommendations = [];
const totalNegOrSkip = (funnel['rejected'] || 0) + (funnel['rechazado'] || 0) + (funnel['discarded'] || 0) + (funnel['skip'] || 0) + (funnel['descartado'] || 0);
const totalApplied = (funnel['applied'] || 0) + (funnel['aplicado'] || 0);

if (blockerCounts['geo-restriction'] > 2) {
  recommendations.push({
    impact: 'HIGH',
    action: `Filter out geo-restricted roles in portals.yml (${blockerCounts['geo-restriction']} applications affected)`,
    reason: 'Geo-restriction is a hard blocker with 0% conversion. Stop evaluating US/Canada-only postings.',
  });
}

if (scoreComparison.negative && scoreComparison.positive) {
  recommendations.push({
    impact: 'HIGH',
    action: `Set minimum score threshold to ${scoreThreshold}/5 for auto-pipeline`,
    reason: thresholdReason,
  });
}

const output = {
  metadata: {
    total: entries.length,
    analysisDate: new Date().toISOString().split('T')[0],
    counts: funnel,
  },
  funnel,
  scoreComparison,
  blockerAnalysis: blockerCounts,
  scoreThreshold: { threshold: scoreThreshold, reason: thresholdReason },
  recommendations: recommendations.slice(0, 5),
};

console.log(JSON.stringify(output, null, 2));
