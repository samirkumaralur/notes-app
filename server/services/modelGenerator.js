import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db.js";
import { runRadarFetch } from "./radar.js";

// Lazy-init so the module loads even without an API key.
let client = null;
function getClient() {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const e = new Error(
      "ANTHROPIC_API_KEY is not set. Add it to server/.env and restart. Get one at https://console.anthropic.com/settings/keys"
    );
    e.status = 503;
    throw e;
  }
  client = new Anthropic({ apiKey });
  return client;
}

// JSON-schema for the tool Claude calls. The Anthropic API guarantees the
// returned `input` is valid JSON matching this shape — no regex extraction, no
// "Model returned no JSON object" surprises.
const MODEL_OBJECT_SCHEMA = {
  type: "object",
  properties: {
    id:       { type: "string", description: "kebab-case unique id (e.g. 'llama-3-3-70b')" },
    name:     { type: "string", description: "Public model name (e.g. 'Llama 3.3 70B Instruct')" },
    org:      { type: "string", description: "Releasing org/lab (e.g. 'Meta', 'DeepSeek-AI')" },
    license:  { type: "string", description: "License name. Use 'Unknown' if genuinely unknown." },
    params:   { type: "string", description: "Size string like '7B', '70B', '13B MoE'" },
    link:     { type: "string", description: "Primary URL — prefer the URL from the candidate item. Hugging Face or GitHub page." },
    tagline:  { type: "string", description: "Plain-English one-liner under 120 chars. No jargon. Example: 'A small, fast chat AI you can run on your laptop without internet.'" },

    kid_explanation: {
      type: "string",
      description: "2-3 sentences a curious 12-year-old can understand. Use a fun analogy. Example for a chat LLM: 'Imagine a really smart friend who has read most of the internet and can answer almost any question. This model is like that friend, but small enough to live on your computer instead of a giant server in the cloud.' NO technical terms — say 'brain', 'memory', 'super-fast typing', not 'parameters', 'context window', 'inference'."
    },

    usage: {
      type: "string",
      description: "2-3 short paragraphs in plain English explaining (1) what it does, (2) what it's good at, (3) what it's not great at. Imagine you're explaining to a non-engineer friend over coffee. NO unexplained jargon. If you must use a term like 'context window' or 'quantization', define it in the same sentence in plain language. Markdown allowed for emphasis/lists."
    },

    comparison: {
      type: "array",
      description: "MANDATORY — 3-4 honest comparison rows. First row is ALWAYS this model itself. Next 2-3 rows are well-known alternatives a developer would realistically consider (e.g. for a 7B open chat model, alternatives might be Llama 3.1 8B, Mistral 7B, GPT-4o-mini API). Be honest — don't make this model win every column. If you genuinely can't think of 2 alternatives, this model probably shouldn't be in the catalog at all.",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          name:       { type: "string", description: "Model name (e.g. 'Llama 3.3 70B' or 'GPT-4o-mini')" },
          strengths:  { type: "string", description: "What this model does well (1 short sentence)" },
          weak_spots: { type: "string", description: "Where it falls short (1 short sentence, honest)" },
          best_for:   { type: "string", description: "The one use case where this model is the right pick (1 short sentence)" },
        },
        required: ["name", "strengths", "weak_spots", "best_for"],
      },
    },

    setup: {
      type: "string",
      description: "Personal-system setup. MUST include: (1) realistic hardware requirements (VRAM/RAM/disk) for THIS specific model size — match the size, e.g. don't say 8 GB VRAM for a 70B model, (2) the correct pip install command — only real PyPI packages, (3) any system deps needed (ffmpeg, espeak-ng, etc.) for THIS model, (4) the canonical way to load this model — prefer transformers/diffusers for HF models, Ollama for chat LLMs that have an Ollama tag, vendor SDK only if the model ships its own. Wrap commands in triple-backtick bash blocks. NEVER invent CLI flags or pip packages."
    },

    problem: {
      type: "string",
      description: "An engaging mini-story (3-5 sentences) about a real person who needs this model. Use a relatable character ('Maya is a teacher who…', 'Raj runs a small podcast…'). End with what they want to do, which the code below will solve. Must match the model's actual modality — don't ask a chat model to make videos."
    },

    code: {
      type: "string",
      description: "A complete, copy-pasteable Python script (30-70 lines including comments) that solves the stated problem using THIS model. STRICT REQUIREMENTS: (a) first line is a comment with the exact `pip install …` command needed, (b) the model id used in code MUST match the URL in `link` — never a placeholder, never a different version, (c) EVERY non-obvious line of code MUST have an inline comment in plain English explaining what it does and why (not 'load model' but '# Load weights into GPU memory — first time downloads ~14 GB'), (d) use only real library APIs. If unsure of an API for a brand-new model, fall back to the canonical generic path: HF chat LLM → `transformers.AutoModelForCausalLM` + `AutoTokenizer`; HF speech → `transformers.pipeline('automatic-speech-recognition', ...)`; HF diffusion → `diffusers.DiffusionPipeline.from_pretrained(...)`; Ollama → `requests.post('http://localhost:11434/api/generate', ...)`, (e) end with a working `if __name__ == '__main__':` block that runs the example end-to-end with sample input the user can change. If you genuinely cannot write working code for this model, SKIP the whole model."
    },
  },
  required: ["id", "name", "org", "license", "params", "link", "tagline", "kid_explanation", "usage", "comparison", "setup", "problem", "code"],
};

const CATEGORY_SCHEMA = {
  type: "object",
  properties: {
    label:       { type: "string", description: "Display label, e.g. 'Chat-based LLMs'" },
    description: { type: "string", description: "Short description of the category" },
    models:      {
      type: "array",
      items: MODEL_OBJECT_SCHEMA,
      minItems: 0,
      description: "ALL genuine model candidates in this category from the live feed. Do not cap — include every real model release. Skip non-model items only (tools, libraries, datasets).",
    },
  },
  required: ["label", "description", "models"],
};

const CATALOG_TOOL = {
  name: "submit_model_catalog",
  description: "Submit the curated catalog of top open-source AI models, organised by category. Call this exactly once.",
  input_schema: {
    type: "object",
    properties: {
      chat:         CATEGORY_SCHEMA,
      voice:        CATEGORY_SCHEMA,
      audio_native: CATEGORY_SCHEMA,
      video:        CATEGORY_SCHEMA,
      codegen:      CATEGORY_SCHEMA,
      ui_testing:   CATEGORY_SCHEMA,
      api_testing:  CATEGORY_SCHEMA,
      perf_testing: CATEGORY_SCHEMA,
    },
    required: ["chat", "voice", "audio_native", "video", "codegen", "ui_testing", "api_testing", "perf_testing"],
  },
};

// Categorise an HF/GitHub/RSS item into one of:
//   ui_testing / api_testing / perf_testing / codegen / video / audio_native / voice / chat / other
// Order matters: most specific first. Notably audio_native (music/sound/audio-LLMs)
// must beat voice (which is now speech-specific only).
function categoriseItem(item) {
  const blob = `${item.title || ""} ${item.description || ""} ${item.source || ""}`.toLowerCase();

  // ─── UI testing / browser automation agents ───
  if (/ui-?tars|webvoyager|web-?agent|browser-?use|computer-?use|gui-?agent|seeact|cogagent|os-?agent|claude-?computer-?use/.test(blob)) {
    return "ui_testing";
  }

  // ─── API testing — extremely rare dedicated models; reserved for genuinely API-tuned models. ───
  if (/\bapi-?test|api-?fuzz|api-?eval|swagger-?llm|openapi-?llm/.test(blob)) {
    return "api_testing";
  }

  // ─── Performance / load testing — also rare. ───
  if (/perf-?test|load-?test|benchmark.?gen|locust-?llm|gatling-?llm/.test(blob)) {
    return "perf_testing";
  }

  // ─── Code generation (must come before chat) ───
  if (/\bcoder?\b|code-?llama|deepseek-?coder|qwen.?coder|starcoder|granite-?code|codestral|codegemma|opencoder|magicoder|wizardcoder/.test(blob)) {
    return "codegen";
  }

  // ─── Video ───
  if (/text-to-video|image-to-video|video.?generation|t2v|i2v/.test(blob)) return "video";
  if (/cogvideo|hunyuanvideo|ltx-video|mochi|allegro|opensora/.test(blob)) return "video";

  // ─── Audio-native (music, sound, audio-LLMs) — must come BEFORE voice ───
  // These handle general audio, not just speech: music generation, sound effects,
  // audio understanding/captioning, multimodal audio-LLMs.
  if (/musicgen|stable-?audio|audiogen|audiolm|audio-?flamingo|qwen.?2-?audio|audiocraft|riffusion|tango.?audio|magnet|encodec|music-?generation|sound-?generation|audio-?generation|audio-?lm/.test(blob)) {
    return "audio_native";
  }

  // ─── Voice (speech-specific only — TTS / ASR / speech-to-speech) ───
  if (/text-to-speech|speech-to-text|automatic.?speech.?recognition|\btts\b|\basr\b|speech-to-speech|whisper|parakeet|kokoro|moshi|seamless/.test(blob)) {
    return "voice";
  }
  if (/voice|tts|asr|tortoise|bark/.test(blob)) return "voice";

  // ─── Chat ───
  if (/text-generation|chat|instruct|conversational|\bllm\b|reasoning model/.test(blob)) return "chat";

  // Weaker fallback: HF org items from known chat-LLM labs.
  if (/hf_org:(meta-llama|mistralai|qwen|deepseek-ai|01-ai|microsoft|google|allenai|moonshotai|minimaxai|baichuan-inc|internlm|openbmb|thudm)/i.test(item.source)) {
    return "chat";
  }

  return "other";
}

const ALL_CATEGORIES = ["chat", "voice", "audio_native", "video", "codegen", "ui_testing", "api_testing", "perf_testing"];

// Pull recent candidates from radar_items grouped by category.
// No per-category cap and no SQL LIMIT — Claude sees EVERY recent item the
// radar caught, so it can include all genuine model releases.
async function loadCandidates({ sinceDays }) {
  const sql = `
    SELECT source, title, description, url, author, published_at, metrics_json
    FROM radar_items
    WHERE datetime(published_at) >= datetime('now', '-${Number(sinceDays)} days')
    ORDER BY datetime(published_at) DESC
  `;
  const result = await db.execute(sql);

  const buckets = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, []]));
  for (const row of result.rows) {
    const cat = categoriseItem(row);
    if (cat === "other") continue;
    buckets[cat].push({
      title: row.title,
      org: row.author,
      url: row.url,
      published_at: row.published_at,
      description: row.description || "",
      source: row.source,
      metrics: safeJson(row.metrics_json),
    });
  }
  return buckets;
}

function safeJson(s) {
  if (!s) return {};
  try { return JSON.parse(s); } catch { return {}; }
}

// Returns a Set of every `link` URL across every previously-saved snapshot.
// Used to skip already-curated models on re-fetch so the user never sees duplicate work.
async function loadSavedModelLinks() {
  const result = await db.execute(`SELECT payload_json FROM model_snapshots`);
  const set = new Set();
  for (const row of result.rows) {
    let catalog;
    try { catalog = JSON.parse(row.payload_json); } catch { continue; }
    for (const cat of Object.values(catalog || {})) {
      if (!cat?.models) continue;
      for (const m of cat.models) {
        if (m.link) set.add(normaliseLink(m.link));
      }
    }
  }
  return set;
}

// Strip trailing slash + lower-case host so http(s)://x.com/Foo and x.com/foo/ match.
function normaliseLink(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    return (u.origin.toLowerCase() + u.pathname.replace(/\/$/, "")).toLowerCase();
  } catch {
    return url.replace(/\/$/, "").toLowerCase();
  }
}

function summariseCandidate(c) {
  const m = c.metrics || {};
  const tags = [];
  if (m.downloads != null) tags.push(`↓${m.downloads}`);
  if (m.likes != null) tags.push(`♥${m.likes}`);
  if (m.stars != null) tags.push(`★${m.stars}`);
  const tagStr = tags.length ? ` (${tags.join(" ")})` : "";
  const desc = c.description ? ` — ${c.description.slice(0, 140)}` : "";
  return `- ${c.title} [${c.source}]${tagStr} — ${c.published_at?.slice(0, 10) || "?"} — ${c.url}${desc}`;
}

function buildPrompt({ period, candidates, radarStats }) {
  const windowText = period === "week" ? "the last 7 days" : "the last 30 days";

  const candidateBlock = ALL_CATEGORIES
    .map((cat) => {
      const list = candidates[cat] || [];
      if (!list.length) return `### ${cat.toUpperCase()}\n(no candidates found in the live feed)\n`;
      return `### ${cat.toUpperCase()} (${list.length} candidates from live feed)\n${list.map(summariseCandidate).join("\n")}`;
    })
    .join("\n\n");

  return `You are an expert curator of open-source AI models. Today's date is ${new Date().toISOString().slice(0, 10)}.

I just fetched live data from a broad radar covering Hugging Face (trending + org feeds across general / voice / code / video / agent labs), GitHub (LLM, voice, code, video, and UI-agent orgs), vendor RSS blogs, multiple subreddits, and Hacker News keyword searches. The radar saw ${radarStats.items_seen} items across ${radarStats.ok}/${radarStats.sources} sources (${radarStats.failed} failed). Below are the candidates from ${windowText}, pre-bucketed by category:

${candidateBlock}

Your task: from these REAL candidates, include EVERY genuine AI model release in the relevant category — **Chat / Voice / Audio-native / Video / Code-generation / UI-testing / API-testing / Performance-testing** — and call the \`submit_model_catalog\` tool with the rich detail for each.

## Critical: every model MUST have a comparison table
- For each model you include, the \`comparison\` field MUST contain 3-4 rows.
- Row 1 is always THIS model.
- Rows 2-4 are real, well-known alternatives a developer would actually weigh against it (other models in the same modality, similar size, or the "obvious" closed-source comparison like GPT-4o-mini / Gemini Flash).
- Be HONEST in the trade-offs. If GPT-4o-mini is faster or cheaper, say so — don't pretend the open-source model wins on every column.
- If you cannot honestly produce 2 alternatives, drop the model entirely rather than padding.

## Selection rules
- Use ONLY models that appear in the candidate list above. Do not invent or substitute models from your training data.
- Include ALL genuine model releases — no cap. Don't trim to a "top N".
- Skip non-model items: tools, libraries, datasets, demo apps, evaluations. Only actual AI models count.
- If the same model appears multiple times (e.g. base + instruct + GGUF variants), include them as separate entries only if they're meaningfully distinct; otherwise collapse to the canonical one.
- Preserve the URL from the candidate item — that's the canonical link.
- For "license" and "params" — if not in the candidate description, infer from the org and model name (e.g. Meta's Llama models use Llama Community License). If genuinely unknown, write "Unknown".
- For each category, set "label" to the human-friendly name and write a one-line "description":
  - chat → "Chat-based LLMs"
  - voice → "Voice-based LLMs"
  - audio_native → "Audio-native models"
  - video → "Video-based LLMs"
  - codegen → "Code-generation LLMs"
  - ui_testing → "UI-testing LLMs" (browser agents, GUI automation, computer-use models)
  - api_testing → "API-testing LLMs" (purpose-built for testing REST/GraphQL APIs)
  - perf_testing → "Performance-testing LLMs" (load/stress test generation)

## Category boundaries — be strict, don't blur lines
- **voice** = speech-only: TTS (Kokoro, Bark, XTTS), ASR (Whisper, Parakeet), speech-to-speech (Moshi, SeamlessM4T).
- **audio_native** = general audio that is NOT speech: music generation (MusicGen, Stable Audio, Riffusion), sound-effect synthesis, audio-language models that caption/understand non-speech sound (Qwen2-Audio, Audio-Flamingo), audio codecs (EnCodec). A model that does BOTH speech and music goes wherever it is primarily marketed.
- A "code-generation" model is one explicitly trained or fine-tuned for programming (Qwen Coder, DeepSeek Coder, StarCoder, Codestral, Granite Code). General-purpose chat models that happen to also code (Llama 3.3, GPT-4) belong in **chat**, NOT codegen.
- A "UI-testing" model is one purpose-built for browser/GUI automation (UI-TARS, WebVoyager, OS-Atlas, CogAgent). A coding LLM that *could* write Playwright scripts is NOT ui_testing — it's codegen. If the live feed has no UI-agent releases, leave \`ui_testing.models\` as an empty array.
- "API-testing" and "Performance-testing" purpose-built models are extremely rare. **If the live feed has no such candidates, return empty model arrays for these categories** — do NOT pad them with general coders. An empty category is honest signal; a padded one is misleading.
- The category's \`label\` and \`description\` are still required even when \`models\` is empty.

## Accuracy rules for setup / problem / code  ← CRITICAL
These three fields will be copy-pasted into a terminal by a real user. They MUST be runnable.

**setup**:
- Hardware: state the realistic VRAM/RAM/disk for THIS specific model size. Don't write "8GB VRAM" for a 70B model.
- pip packages: only real packages on PyPI. If a model needs a custom fork, say so explicitly.
- System deps: include only what THIS model needs (ffmpeg for audio, espeak-ng for some TTS, etc.). Don't pad with irrelevant deps.
- Loading path: pick ONE realistic path per model. Order of preference: (1) Ollama if the model has an official Ollama tag, (2) transformers/diffusers for any HuggingFace model, (3) the vendor's own SDK only when no other option exists.

**problem**:
- Must match the model's actual modality. A chat LLM solves text problems, not video. A TTS model solves speech synthesis, not transcription.
- Pick a scenario a developer would actually face — not a contrived demo.

**code**:
- The model id used in code MUST match the URL in "link". E.g. if link is \`https://huggingface.co/Qwen/Qwen3-7B\`, the code uses \`"Qwen/Qwen3-7B"\` — not a placeholder, not a different version.
- First line: a comment with the exact \`pip install …\` line needed to run the script.
- Use only real library APIs. If you don't know the precise API for a brand-new model, fall back to the canonical generic path:
  - HF chat LLM → \`transformers.AutoModelForCausalLM\` + \`AutoTokenizer\` (always exists)
  - HF speech model → \`transformers.pipeline("automatic-speech-recognition", model=...)\` (always exists)
  - HF diffusion model → \`diffusers.DiffusionPipeline.from_pretrained(...)\` (always exists)
  - Ollama → \`requests.post("http://localhost:11434/api/generate", json={"model": "...", "prompt": "..."})\` (always exists)
- The script ends with \`if __name__ == "__main__":\` running the example end-to-end.
- If you genuinely cannot write working code for this model (e.g. it needs a private SDK that isn't on PyPI), SKIP the model — do not include it.

Call the \`submit_model_catalog\` tool exactly once with all three categories populated.`;
}

function validateCatalog(catalog) {
  const stringFields = ["id", "name", "org", "license", "params", "link", "tagline", "kid_explanation", "usage", "setup", "problem", "code"];
  for (const cat of ALL_CATEGORIES) {
    if (!catalog[cat] || !Array.isArray(catalog[cat].models)) {
      throw new Error(`Missing or invalid category: ${cat}`);
    }
    for (const m of catalog[cat].models) {
      for (const f of stringFields) {
        if (typeof m[f] !== "string" || !m[f].trim()) {
          throw new Error(`Model "${m.name || m.id || "?"}" in ${cat} is missing field: ${f}`);
        }
      }
      if (!Array.isArray(m.comparison) || m.comparison.length < 3) {
        throw new Error(`Model "${m.name}" in ${cat} needs a comparison array with at least 3 entries (this model + 2 alternatives)`);
      }
      for (const row of m.comparison) {
        for (const f of ["name", "strengths", "weak_spots", "best_for"]) {
          if (typeof row[f] !== "string" || !row[f].trim()) {
            throw new Error(`Model "${m.name}" comparison row is missing field: ${f}`);
          }
        }
      }
    }
  }
  return catalog;
}

export async function generateCatalog({ period = "month", onProgress } = {}) {
  if (!["week", "month"].includes(period)) {
    throw new Error("period must be 'week' or 'month'");
  }
  const emit = typeof onProgress === "function" ? onProgress : () => {};
  const anthropic = getClient();

  // 1. Refresh the radar to get truly current data (emits its own per-source events).
  console.log(`[modelGenerator] Refreshing radar for period=${period}...`);
  const radarStats = await runRadarFetch({ onProgress: emit });
  console.log(`[modelGenerator] Radar: ${radarStats.ok}/${radarStats.sources} sources ok, ${radarStats.items_upserted} items written`);

  // 2. Pull recent candidates filtered by period.
  const sinceDays = period === "week" ? 7 : 30;
  const candidatesRaw = await loadCandidates({ sinceDays });

  // 2a. Dedup against previously-saved snapshots — never re-curate a model the user
  //     has already saved. Tracks per-category counts of what was skipped.
  const savedLinks = await loadSavedModelLinks();
  const skippedCounts = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, 0]));
  const candidates = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, []]));
  for (const cat of ALL_CATEGORIES) {
    for (const item of candidatesRaw[cat]) {
      if (savedLinks.has(normaliseLink(item.url))) {
        skippedCounts[cat] += 1;
      } else {
        candidates[cat].push(item);
      }
    }
  }
  const totalSkipped = Object.values(skippedCounts).reduce((a, b) => a + b, 0);
  console.log(`[modelGenerator] Skipped ${totalSkipped} candidates already in saved snapshots:`, skippedCounts);
  emit({ type: "already_saved", total: totalSkipped, byCategory: skippedCounts });

  const counts = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, candidates[c].length]));
  const candidateCount = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`[modelGenerator] Candidates after dedup:`, counts);
  emit({ type: "candidates", ...counts, total: candidateCount });

  if (candidateCount === 0) {
    const e = new Error(
      totalSkipped > 0
        ? `All ${totalSkipped} candidates this week are already in your saved snapshots. Nothing new to curate.`
        : "No candidate model releases found in the live feed for this window. Try widening the window, or check the radar logs for source failures."
    );
    e.status = 502;
    throw e;
  }

  // 3. Hand candidates to Claude with a structured tool call.
  //    tool_choice forces Claude to call submit_model_catalog with valid JSON
  //    matching CATALOG_TOOL.input_schema — no text parsing, no truncation surprises.
  //    Streaming is required because max_tokens is high enough that the SDK
  //    enforces it; we also use the stream to emit live progress to the UI.
  const prompt = buildPrompt({ period, candidates, radarStats });
  emit({ type: "claude_start", prompt_chars: prompt.length });

  const stream = anthropic.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 64000,        // Sonnet 4.6 ceiling — needed when many candidates exist
    tools: [CATALOG_TOOL],
    tool_choice: { type: "tool", name: CATALOG_TOOL.name },
    messages: [{ role: "user", content: prompt }],
  });

  // Watch input_json_delta events to emit "Nk chars streamed" progress for the UI.
  let toolChars = 0;
  let lastEmit = 0;
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta?.type === "input_json_delta") {
      toolChars += (event.delta.partial_json || "").length;
      if (toolChars - lastEmit >= 1000) {
        emit({ type: "claude_progress", chars: toolChars });
        lastEmit = toolChars;
      }
    }
  }

  const finalMessage = await stream.finalMessage();

  if (finalMessage.stop_reason === "max_tokens") {
    console.warn(
      "[modelGenerator] Hit max_tokens cap mid-tool-call — output may be truncated. " +
      "Tighten the prompt or reduce model count."
    );
  }

  emit({
    type: "claude_done",
    input_tokens: finalMessage.usage?.input_tokens,
    output_tokens: finalMessage.usage?.output_tokens,
    stop_reason: finalMessage.stop_reason,
  });

  const toolUse = finalMessage.content.find((b) => b.type === "tool_use" && b.name === CATALOG_TOOL.name);
  if (!toolUse) {
    const textBlock = finalMessage.content.find((b) => b.type === "text");
    console.error("[modelGenerator] Claude did not call the tool. Stop reason:", finalMessage.stop_reason);
    console.error("[modelGenerator] Text block (if any):", textBlock?.text?.slice(0, 500));
    throw new Error(
      finalMessage.stop_reason === "max_tokens"
        ? "Claude hit the token cap before completing the tool call. Try the 'week' window or reduce candidates."
        : "Claude did not call submit_model_catalog. Check server logs."
    );
  }

  const catalog = validateCatalog(toolUse.input);

  return {
    catalog,
    meta: {
      period,
      generated_at: new Date().toISOString(),
      model: finalMessage.model,
      input_tokens: finalMessage.usage?.input_tokens,
      output_tokens: finalMessage.usage?.output_tokens,
      radar: {
        sources_ok: radarStats.ok,
        sources_total: radarStats.sources,
        items_seen: radarStats.items_seen,
        candidates: counts,
        skipped_already_saved: totalSkipped,
      },
    },
  };
}
