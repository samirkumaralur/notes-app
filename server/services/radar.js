import { XMLParser } from "fast-xml-parser";
import { db } from "../db.js";

const HF_ORGS = [
  // ─── General-purpose chat / foundation labs ───
  "meta-llama", "mistralai", "google", "microsoft", "nvidia", "stabilityai", "allenai",
  "deepseek-ai", "Qwen", "THUDM", "01-ai", "internlm", "OpenBMB",
  "baichuan-inc", "moonshotai", "MiniMaxAI", "Tencent", "ByteDance-Seed",
  "facebook", "apple", "xai-org", "CohereLabs", "NousResearch", "LiquidAI",
  "HuggingFaceTB", "HuggingFaceH4", "cognitivecomputations",

  // ─── Voice / Audio (TTS, ASR, speech-to-speech) ───
  "openai", "suno", "coqui", "kyutai", "hexgrad", "fishaudio",
  "parler-tts", "OuteAI", "FunAudioLLM", "sesame", "ResembleAI", "neonbjb", "amphion",

  // ─── Code-generation specialists ───
  "bigcode", "ibm-granite", "Salesforce", "JetBrains", "WizardLMTeam", "abacusai",

  // ─── Video generation ───
  "genmo", "Lightricks", "rhymes-ai", "hpcai-tech",

  // ─── Agentic / UI-automation / multi-modal ───
  "bytedance-research", "OpenGVLab", "facebookresearch",
];

const GITHUB_ORGS = [
  // General LLM labs (openai/whisper, huggingface/parler-tts also covered here)
  "meta-llama", "mistralai", "openai", "google-deepmind", "google-research",
  "deepseek-ai", "QwenLM", "THUDM", "01-ai", "OpenBMB",
  "MoonshotAI", "MiniMax-AI", "InternLM", "huggingface", "microsoft",
  "anthropics", "xai-org", "NousResearch", "facebookresearch",
  // Voice / audio specialists
  "suno-ai", "coqui-ai", "kyutai-labs", "fishaudio", "myshell-ai",
  // Code generation
  "bigcode-project", "Salesforce", "ibm-granite", "JetBrains",
  // Video generation
  "Tencent", "Lightricks", "genmoai", "hpcaitech",
  // UI agents / browser automation
  "bytedance", "browser-use", "OS-Copilot", "OpenInterpreter",
];

const RSS_FEEDS = [
  // Vendor blogs
  { id: "anthropic", url: "https://www.anthropic.com/news/rss.xml" },
  { id: "openai", url: "https://openai.com/blog/rss.xml" },
  { id: "deepmind", url: "https://deepmind.google/blog/rss.xml" },
  { id: "meta", url: "https://ai.meta.com/blog/rss/" },
  { id: "mistral", url: "https://mistral.ai/news/feed.xml" },
  { id: "cohere", url: "https://cohere.com/blog/rss.xml" },
  { id: "qwen", url: "https://qwenlm.github.io/index.xml" },
  // Aggregators / community
  { id: "hf_blog", url: "https://huggingface.co/blog/feed.xml" },
  { id: "bair", url: "https://bair.berkeley.edu/blog/feed.xml" },
  { id: "stability", url: "https://stability.ai/news?format=rss" },
];

const HN_QUERIES = [
  // Chinese labs (often only surfaced here)
  "DeepSeek", "Qwen", "Kimi", "Moonshot",
  // Major model families
  "Llama", "Mistral", "Gemma", "Phi",
  // Voice
  "Whisper", "Kokoro TTS", "Parakeet",
  // Code
  "StarCoder", "Codestral",
  // Video
  "HunyuanVideo", "CogVideo", "LTX-Video",
  // UI / agents
  "UI-TARS", "browser-use",
];

const REDDIT_SUBS = [
  { name: "LocalLLaMA",       url: "https://www.reddit.com/r/LocalLLaMA/top.json?t=week&limit=50",       minScore: 50 },
  { name: "StableDiffusion",  url: "https://www.reddit.com/r/StableDiffusion/top.json?t=week&limit=25",  minScore: 100 },
  { name: "MachineLearning",  url: "https://www.reddit.com/r/MachineLearning/top.json?t=week&limit=25",  minScore: 80  },
];

const FETCH_TIMEOUT_MS = 12000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

async function fetchJson(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function isRecent(dateStr) {
  if (!dateStr) return true; // unknown date — include
  const t = Date.parse(dateStr);
  if (Number.isNaN(t)) return true;
  return Date.now() - t < SEVEN_DAYS_MS;
}

// ────────────────────────── HuggingFace ──────────────────────────

async function fetchHfTrending() {
  const data = await fetchJson(
    "https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=50"
  );
  return data
    .filter((m) => (m.downloads || 0) >= 100 || (m.likes || 0) >= 5) // apply threshold for general trending
    .map((m) => ({
      source: "hf_trending",
      external_id: m.id || m.modelId,
      title: m.id || m.modelId,
      description: m.pipeline_tag ? `[${m.pipeline_tag}] ${(m.tags || []).slice(0, 4).join(", ")}` : null,
      url: `https://huggingface.co/${m.id || m.modelId}`,
      author: (m.id || m.modelId || "").split("/")[0],
      published_at: m.lastModified || m.createdAt,
      metrics: { downloads: m.downloads || 0, likes: m.likes || 0, trending: m.trendingScore },
    }));
}

async function fetchHfOrg(org) {
  const data = await fetchJson(
    `https://huggingface.co/api/models?author=${encodeURIComponent(org)}&sort=createdAt&direction=-1&limit=10`
  );
  // No metrics threshold for org-specific (org itself is the quality signal)
  return data
    .filter((m) => isRecent(m.createdAt || m.lastModified))
    .map((m) => ({
      source: `hf_org:${org}`,
      external_id: m.id || m.modelId,
      title: m.id || m.modelId,
      description: m.pipeline_tag ? `[${m.pipeline_tag}] ${(m.tags || []).slice(0, 4).join(", ")}` : null,
      url: `https://huggingface.co/${m.id || m.modelId}`,
      author: org,
      published_at: m.createdAt || m.lastModified,
      metrics: { downloads: m.downloads || 0, likes: m.likes || 0 },
    }));
}

// ────────────────────────── GitHub ──────────────────────────

async function fetchGithubOrg(org) {
  const headers = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const data = await fetchJson(
    `https://api.github.com/orgs/${encodeURIComponent(org)}/repos?sort=updated&per_page=10`,
    { headers }
  );
  return data
    .filter((r) => isRecent(r.pushed_at || r.updated_at))
    .filter((r) => {
      const blob = `${r.name} ${r.description || ""}`.toLowerCase();
      return /model|llm|release|v\d/i.test(blob);
    })
    .map((r) => ({
      source: `github_org:${org}`,
      external_id: r.full_name,
      title: r.full_name,
      description: r.description,
      url: r.html_url,
      author: org,
      published_at: r.pushed_at || r.updated_at,
      metrics: { stars: r.stargazers_count, forks: r.forks_count },
    }));
}

// ────────────────────────── RSS / Atom ──────────────────────────

function parseRssFeed(xmlText, feedId) {
  const parsed = xmlParser.parse(xmlText);
  // RSS 2.0: rss.channel.item[]    Atom: feed.entry[]
  const rssItems = parsed?.rss?.channel?.item;
  const atomItems = parsed?.feed?.entry;
  const items = (rssItems ? (Array.isArray(rssItems) ? rssItems : [rssItems]) : null) ||
                (atomItems ? (Array.isArray(atomItems) ? atomItems : [atomItems]) : null) ||
                [];

  return items.map((it) => {
    const link =
      typeof it.link === "string"
        ? it.link
        : it.link?.["@_href"] || it.link?.[0]?.["@_href"] || it.guid?.["#text"] || it.guid || "";
    const title = typeof it.title === "string" ? it.title : it.title?.["#text"] || "";
    const desc = it.description || it.summary || it.content || "";
    const descText = typeof desc === "string" ? desc : desc?.["#text"] || "";
    const pubDate = it.pubDate || it.updated || it.published || "";
    const guid = (typeof it.guid === "string" ? it.guid : it.guid?.["#text"]) || link || title;

    return {
      source: `rss:${feedId}`,
      external_id: guid,
      title: title.toString().trim(),
      description: descText.toString().replace(/<[^>]+>/g, "").slice(0, 280).trim() || null,
      url: link,
      author: feedId,
      published_at: pubDate || null,
      metrics: {},
    };
  }).filter((x) => x.url && x.title);
}

async function fetchRss({ id, url }) {
  const xml = await fetchText(url, { headers: { "User-Agent": "samlearn-radar/1.0" } });
  return parseRssFeed(xml, id).filter((x) => isRecent(x.published_at));
}

// ────────────────────────── Reddit ──────────────────────────

async function fetchReddit({ name, url, minScore }) {
  const data = await fetchJson(url, {
    headers: { "User-Agent": "samlearn-radar/1.0 (by /u/samirudemy)" },
  });
  const posts = data?.data?.children || [];
  return posts
    .map((p) => p.data)
    .filter((p) => (p.score || 0) >= minScore)
    .map((p) => ({
      source: `reddit:${name}`,
      external_id: p.id,
      title: p.title,
      description: p.selftext ? p.selftext.slice(0, 280) : null,
      url: p.url_overridden_by_dest || `https://reddit.com${p.permalink}`,
      author: `u/${p.author}`,
      published_at: new Date(p.created_utc * 1000).toISOString(),
      metrics: { score: p.score, comments: p.num_comments },
    }));
}

// ────────────────────────── Hacker News (Algolia) ──────────────────────────

async function fetchHnQuery(query) {
  const data = await fetchJson(
    `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=10`
  );
  const hits = data?.hits || [];
  return hits
    .filter((h) => isRecent(h.created_at) && (h.points || 0) >= 20)
    .map((h) => ({
      source: `hn:${query}`,
      external_id: h.objectID,
      title: h.title,
      description: null,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      author: h.author,
      published_at: h.created_at,
      metrics: { points: h.points, comments: h.num_comments },
    }));
}

// ────────────────────────── Orchestrator ──────────────────────────

export async function runRadarFetch({ onProgress } = {}) {
  const emit = typeof onProgress === "function" ? onProgress : () => {};

  const tasks = [
    { name: "hf_trending", fn: () => fetchHfTrending() },
    ...HF_ORGS.map((o) => ({ name: `hf_org:${o}`, fn: () => fetchHfOrg(o) })),
    ...GITHUB_ORGS.map((o) => ({ name: `github_org:${o}`, fn: () => fetchGithubOrg(o) })),
    ...RSS_FEEDS.map((f) => ({ name: `rss:${f.id}`, fn: () => fetchRss(f) })),
    ...REDDIT_SUBS.map((s) => ({ name: `reddit:${s.name}`, fn: () => fetchReddit(s) })),
    ...HN_QUERIES.map((q) => ({ name: `hn:${q}`, fn: () => fetchHnQuery(q) })),
  ];

  const stats = { sources: tasks.length, ok: 0, failed: 0, items_seen: 0, items_upserted: 0, errors: [] };
  const allItems = [];

  emit({ type: "radar_start", total: tasks.length });

  // Wrap each task so we emit per-source events as soon as they settle.
  await Promise.all(
    tasks.map((t, i) =>
      t.fn()
        .then((items) => {
          stats.ok += 1;
          stats.items_seen += items.length;
          allItems.push(...items);
          emit({
            type: "source",
            index: i + 1,
            name: t.name,
            status: "ok",
            items: items.length,
            ok: stats.ok,
            failed: stats.failed,
          });
        })
        .catch((err) => {
          stats.failed += 1;
          stats.errors.push({ source: t.name, error: err?.message || String(err) });
          emit({
            type: "source",
            index: i + 1,
            name: t.name,
            status: "failed",
            error: err?.message || String(err),
            ok: stats.ok,
            failed: stats.failed,
          });
        })
    )
  );

  // Dedupe by URL within this batch (last-write-wins; later sources override earlier ones)
  const byUrl = new Map();
  for (const item of allItems) {
    if (item.url) byUrl.set(item.url, item);
  }
  const deduped = [...byUrl.values()];

  for (const item of deduped) {
    try {
      await db.execute({
        sql: `
          INSERT INTO radar_items
            (source, external_id, title, description, url, author, published_at, metrics_json, fetched_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(source, external_id) DO UPDATE SET
            title = excluded.title,
            description = excluded.description,
            url = excluded.url,
            metrics_json = excluded.metrics_json,
            fetched_at = excluded.fetched_at
        `,
        args: [
          item.source,
          item.external_id,
          item.title,
          item.description,
          item.url,
          item.author,
          item.published_at,
          JSON.stringify(item.metrics || {}),
        ],
      });
      stats.items_upserted += 1;
    } catch (e) {
      stats.errors.push({ source: item.source, error: `upsert failed: ${e.message}` });
    }
  }

  emit({
    type: "radar_done",
    sources_ok: stats.ok,
    sources_total: stats.sources,
    items_seen: stats.items_seen,
    items_upserted: stats.items_upserted,
  });

  return stats;
}

export async function listRadarItems({ category, limit = 100, sinceDays = 7 } = {}) {
  const conditions = ["published_at IS NOT NULL", `datetime(published_at) >= datetime('now', '-${Number(sinceDays)} days')`];
  const args = [];

  if (category && category !== "all") {
    if (category === "huggingface") conditions.push("(source = 'hf_trending' OR source LIKE 'hf_org:%')");
    else if (category === "github") conditions.push("source LIKE 'github_org:%'");
    else if (category === "blogs") conditions.push("source LIKE 'rss:%'");
    else if (category === "community") conditions.push("(source LIKE 'reddit:%' OR source LIKE 'hn:%')");
  }

  const sql = `
    SELECT id, source, external_id, title, description, url, author, published_at, metrics_json, fetched_at
    FROM radar_items
    WHERE ${conditions.join(" AND ")}
    ORDER BY datetime(published_at) DESC
    LIMIT ?
  `;
  args.push(Number(limit));

  const result = await db.execute({ sql, args });
  return result.rows.map((r) => ({
    ...r,
    metrics: r.metrics_json ? safeJson(r.metrics_json) : {},
  }));
}

function safeJson(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
