// static guard that proves the source code contains no networking code.
// it fails the build (exit code 1) if any network module or browser network api appears in src/.
// run it with: npm run check:network (it also runs as part of npm test and in github actions).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'src';

// forbidden imports and globals, each with a short reason
const RULES = [
  { re: /from\s+['"](node:)?(http|https|http2|net|dgram|tls|dns)['"]/, why: 'node network module import' },
  { re: /require\(\s*['"](node:)?(http|https|http2|net|dgram|tls|dns)['"]\s*\)/, why: 'node network module require' },
  { re: /from\s+['"](axios|node-fetch|undici|got|ky|superagent|socket\.io-client|ws)['"]/, why: 'http client library' },
  { re: /\bfetch\s*\(/, why: 'fetch() call' },
  { re: /\bXMLHttpRequest\b/, why: 'XMLHttpRequest' },
  { re: /\bnew\s+WebSocket\b/, why: 'WebSocket' },
  { re: /\bnavigator\.sendBeacon\b/, why: 'sendBeacon' },
  { re: /\bEventSource\b/, why: 'EventSource' },
  { re: /\bnet\.request\b|\bnet\.fetch\b/, why: 'electron net module' },
];

/** recursively lists every source file under a folder. */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(ts|tsx|js|mjs|cjs)$/.test(name) ? [path] : [];
  });
}

const problems = [];
for (const file of walk(ROOT)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.trim().startsWith('//')) return;
    for (const rule of RULES) {
      if (rule.re.test(line)) problems.push(`${relative('.', file)}:${i + 1}  ${rule.why}`);
    }
  });
}

if (problems.length) {
  console.error('Network code found. Vigilo must stay zero-network:\n' + problems.join('\n'));
  process.exit(1);
}
console.log(`Zero-network check passed: ${walk(ROOT).length} source files scanned, no network code found.`);
