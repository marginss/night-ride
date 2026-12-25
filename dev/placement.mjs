// Writes src/vibe/placement.js from the artifact packs: node dev/placement.mjs
import { writeFileSync } from 'node:fs';
import { ARTIFACTS } from '../public/world/artifacts.js';
import { LAYOUT_NAMES, allowed } from '../public/world/layouts.js';

const groups = new Map();
for (const a of ARTIFACTS.values()) {
  if (a.inner) continue;
  const out = LAYOUT_NAMES.filter((l) => !a.roles.some((role) => allowed(a, l, role))).join(' ');
  if (out) groups.set(out, [...(groups.get(out) || []), a.id]);
}
const lines = [...groups].map(([out, ids]) => `${out}: ${ids.join(' ')}`).sort();
const catalog = {};
for (const a of ARTIFACTS.values()) {
  if (a.inner) continue; // backdrops compose.js chooses by itself
  const role = a.roles.includes('mover') ? 'moving' : a.roles.includes('hero') ? 'landmarks' : a.roles.includes('mid') ? 'buildings and objects' : a.roles.includes('sky') ? 'in the sky' : 'ground cover';
  (catalog[role] ||= []).push(a.id);
}
const pieces = Object.entries(catalog).map(([role, ids]) => `  ${JSON.stringify(role)}: '${ids.join(' ')}',`);
writeFileSync(new URL('../src/vibe/placement.js', import.meta.url), `// Landforms where an artifact cannot stand, taken from the packs by dev/placement.mjs.\nexport const IMPOSSIBLE = \`\n${lines.join('\n')}\n\`;\n\n// Every piece a scene can ask for.\nexport const CATALOG = {\n${pieces.join('\n')}\n};\n`);
