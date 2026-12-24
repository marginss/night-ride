// Writes src/vibe/placement.js from the artifact packs: node dev/placement.mjs
import { writeFileSync } from 'node:fs';
import { ARTIFACTS } from '../public/world/artifacts.js';
import { LAYOUT_NAMES } from '../public/world/layouts.js';

const groups = new Map();
for (const a of ARTIFACTS.values()) {
  const out = LAYOUT_NAMES.filter((l) => (a.layouts && !a.layouts.includes(l)) || a.not?.includes(l)).join(' ');
  if (out) groups.set(out, [...(groups.get(out) || []), a.id]);
}
const lines = [...groups].map(([out, ids]) => `${out}: ${ids.join(' ')}`).sort();
writeFileSync(new URL('../src/vibe/placement.js', import.meta.url), `// Landforms where an artifact cannot stand, taken from the packs by dev/placement.mjs.\nexport const IMPOSSIBLE = \`\n${lines.join('\n')}\n\`;\n`);
