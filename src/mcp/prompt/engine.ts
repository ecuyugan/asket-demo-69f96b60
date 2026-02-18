import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, "templates");

// ── Template cache ───────────────────────────────────────────────
const templateCache = new Map<string, string>();

export function loadTemplate(name: string): string {
  const cached = templateCache.get(name);
  if (cached) return cached;
  const filePath = join(TEMPLATES_DIR, `${name}.md`);
  const content = readFileSync(filePath, "utf-8");
  templateCache.set(name, content);
  return content;
}

// ── Interpolation ────────────────────────────────────────────────
export function interpolate(
  template: string,
  vars: Record<string, string | string[] | undefined>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const val = vars[key];
    if (val === undefined) return "";
    if (Array.isArray(val)) {
      return val.length > 0 ? val.map((v) => `- ${v}`).join("\n") : "";
    }
    return val;
  });
}

// ── Tone-conditional blocks ──────────────────────────────────────
// Matches {{#tone:friendly}} ... {{/tone:friendly}} blocks and keeps
// only the block matching the active tone.
export function applyToneBlocks(template: string, activeTone: string): string {
  return template.replace(
    /\{\{#tone:(\w+)\}\}\n?([\s\S]*?)\{\{\/tone:\1\}\}\n?/g,
    (_match, tone: string, body: string) => {
      return tone === activeTone ? body : "";
    }
  );
}

// ── Section extraction ───────────────────────────────────────────
// Splits markdown with `## Section [id=x]` headers into a Map<id, content>.
export function extractSections(
  markdown: string
): Map<string, string> {
  const sections = new Map<string, string>();
  const pattern = /^## .+?\[id=(\w+)\]\s*$/gm;
  const matches = [...markdown.matchAll(pattern)];
  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    const start = matches[i].index! + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index! : markdown.length;
    sections.set(id, markdown.slice(start, end).trim());
  }
  return sections;
}

// ── Section registry (for future frontend checkbox UI) ───────────
export interface SectionMeta {
  id: string;
  name: string;
  description: string;
  defaultEnabled: boolean;
}

export const SECTION_REGISTRY: SectionMeta[] = [
  {
    id: "personality",
    name: "Personality & Tone",
    description:
      "Sets the AI's communication style — friendly, professional, casual, luxury, or playful",
    defaultEnabled: true,
  },
  {
    id: "toolGuidance",
    name: "Tool Usage Rules",
    description:
      "Guides when and how to use each of the 14 shopping tools (search, cart, checkout, etc.)",
    defaultEnabled: true,
  },
  {
    id: "scenarios",
    name: "Edge-Case Handling",
    description:
      "How to handle no results, out-of-stock, vague greetings, off-topic questions, and more",
    defaultEnabled: true,
  },
  {
    id: "guardrails",
    name: "Safety & Guardrails",
    description:
      "Default safety rules plus any custom merchant-specific restrictions",
    defaultEnabled: true,
  },
  {
    id: "conversationFlow",
    name: "Conversation Flow",
    description:
      "Guides the customer through greeting, browsing, cart, checkout, and support stages",
    defaultEnabled: true,
  },
];
