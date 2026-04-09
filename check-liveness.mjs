#!/usr/bin/env node
/**
 * check-liveness.mjs — Check if URLs in pipeline.md are still active
 *
 * Uses fetch to verify job posting URLs are still accessible.
 * Useful for cleaning up stale entries before processing.
 *
 * Run: node check-liveness.mjs [--fix]
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const CAREER_OPS = dirname(fileURLToPath(import.meta.url));
const PIPELINE_FILE = join(CAREER_OPS, 'data/pipeline.md');
const FIX = process.argv.includes('--fix');

if (!existsSync(PIPELINE_FILE)) {
  console.log('No pipeline.md found. Nothing to check.');
  process.exit(0);
}

const content = readFileSync(PIPELINE_FILE, 'utf-8');
const lines = content.split('\n');

const urlPattern = /- \[ \] (https?:\/\/[^\s|]+)/;
const pendingUrls = [];

for (const line of lines) {
  const match = line.match(urlPattern);
  if (match) {
    pendingUrls.push({ url: match[1], line });
  }
}

console.log(`\n🔍 Checking ${pendingUrls.length} pending URLs...\n`);

let alive = 0;
let dead = 0;
const deadUrls = [];

for (const { url, line } of pendingUrls) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    const res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; career-ops/1.0)' },
    });
    clearTimeout(timeout);

    if (res.ok || res.status === 405) {
      console.log(`✅ ${url}`);
      alive++;
    } else if (res.status === 404 || res.status === 410) {
      console.log(`❌ ${res.status}: ${url}`);
      dead++;
      deadUrls.push({ url, line, status: res.status });
    } else {
      console.log(`⚠️  ${res.status}: ${url}`);
      alive++;
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      console.log(`⏱️  Timeout: ${url}`);
    } else {
      console.log(`⚠️  Error (${err.message.slice(0, 50)}): ${url}`);
    }
    alive++;
  }
}

console.log(`\n📊 ${alive} alive, ${dead} dead`);

if (FIX && dead > 0) {
  let newContent = content;
  for (const { url, line } of deadUrls) {
    newContent = newContent.replace(line, line.replace('- [ ]', '- [!]') + ' — dead link (404/410)');
  }
  writeFileSync(PIPELINE_FILE, newContent);
  console.log(`✅ Marked ${dead} dead links with [!] in pipeline.md`);
} else if (dead > 0) {
  console.log('Use --fix to mark dead links in pipeline.md');
}
