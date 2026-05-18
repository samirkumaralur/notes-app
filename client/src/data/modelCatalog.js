// Curated catalog of recent top open-source LLMs.
// 3 models per category — picked for personal-hardware viability + popularity.
// Update this file as new models release.

export const CATALOG = {
  chat: {
    label: "Chat-based LLMs",
    description: "Text-in, text-out conversational models. Great for chatbots, Q&A, code assistance.",
    models: [
      {
        id: "llama-3-3-70b",
        name: "Llama 3.3 70B Instruct",
        org: "Meta",
        license: "Llama 3.3 Community License",
        params: "70B",
        link: "https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct",
        tagline:
          "Meta's flagship open-weight chat model. Matches Llama 3.1 405B on most benchmarks at 1/6th the size.",
        usage: `Conversational AI, instruction following, tool use, multilingual chat (8 languages: English, German, French, Italian, Portuguese, Hindi, Spanish, Thai). Best for production assistants and chatbots where you need open weights and predictable behavior.

Strengths: long context (128k tokens), strong reasoning, good function-calling.
Weak spots: not as good at code as Qwen 2.5 Coder, not as cheap to run as smaller 8B siblings.`,
        setup: `## Hardware
- **Minimum (4-bit quantized via Ollama):** 40GB RAM (CPU) or 24GB VRAM (GPU). Apple Silicon M2/M3 Max with 64GB unified memory works.
- **Full FP16:** 140GB VRAM (2× A100 80GB). Not realistic on personal hardware.

## Easiest path: Ollama (recommended for personal use)

\`\`\`bash
# 1. Install Ollama
curl -fsSL https://ollama.com/install.sh | sh
# macOS alternative: brew install ollama

# 2. Pull the 4-bit quantized version (~43GB download)
ollama pull llama3.3

# 3. Test it interactively
ollama run llama3.3
# Type your prompt, Ctrl-D to exit

# 4. Confirm the API is running
curl http://localhost:11434/api/tags
\`\`\`

## Heavyweight path: Hugging Face Transformers (needs a GPU)

\`\`\`bash
# 1. Login to HF (required — Llama is gated)
pip install huggingface_hub
huggingface-cli login
# Paste your HF token (https://huggingface.co/settings/tokens)
# Then visit https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct and click "Request access"

# 2. Install deps
pip install transformers accelerate bitsandbytes torch
\`\`\``,
        problem: `**Customer-support chatbot for product docs**

You sell a SaaS product with ~500 pages of documentation. You want a chatbot that answers user questions accurately, cites the source page, runs entirely on your own server, and never sends user data to OpenAI/Anthropic.`,
        code: `# Requires: Ollama running locally with llama3.3 pulled (see setup above)
# pip install requests

import requests

OLLAMA_URL = "http://localhost:11434/api/generate"

def ask_llama(prompt: str) -> str:
    response = requests.post(OLLAMA_URL, json={
        "model": "llama3.3",
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.2, "num_predict": 512},
    })
    response.raise_for_status()
    return response.json()["response"]

# --- Pretend this is your product docs ---
DOCS = """
Page 12 — Password Reset
To reset your password, click 'Forgot Password' on the login screen. We email
a reset link valid for 1 hour. If you don't receive it, check spam.

Page 18 — Billing
We bill monthly on the date you signed up. Cancel anytime from Settings > Billing.
Refunds are pro-rated for annual plans only.
"""

def answer_question(question: str) -> str:
    prompt = f"""You are a customer-support assistant. Use ONLY the documentation below.
If the answer isn't in the docs, say "I don't know — please contact support."
Always cite the page number.

DOCUMENTATION:
{DOCS}

QUESTION: {question}

ANSWER:"""
    return ask_llama(prompt)

if __name__ == "__main__":
    print(answer_question("How do I cancel my subscription?"))
    print("---")
    print(answer_question("How do I delete my account?"))  # Not in docs
`,
      },
      {
        id: "qwen-2-5-7b",
        name: "Qwen 2.5 7B Instruct",
        org: "Alibaba",
        license: "Apache 2.0",
        params: "7B",
        link: "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct",
        tagline:
          "The sweet-spot model for personal hardware. Runs on a 16GB GPU or modern Mac. Excellent at code, math, and 29 languages.",
        usage: `General-purpose chat, code generation, math reasoning, multilingual. The most practical "every day" model if you have a single consumer GPU or recent Mac. 32k context (extendable to 128k via YaRN).

Strengths: Apache 2.0 license (commercial use OK), strong code/math, very fast on consumer hardware, excellent tool use.
Weak spots: weaker than 70B+ models for complex multi-step reasoning.`,
        setup: `## Hardware
- **GPU:** 16GB VRAM (RTX 4080, 3090, 4090, A4000+). Works in FP16.
- **GPU low-end (4-bit):** 6GB VRAM (RTX 3060). Slight quality hit.
- **Mac:** M1/M2/M3 with 16GB+ unified memory.
- **CPU only:** works but ~2 tokens/sec; use the GGUF version with llama.cpp instead.

## Path 1 — Transformers (GPU)

\`\`\`bash
# 1. Python 3.10+ and pip
python --version

# 2. Install with the right CUDA wheel (adjust cu121 -> your CUDA)
pip install torch --index-url https://download.pytorch.org/whl/cu121
pip install transformers accelerate

# 3. First run downloads ~15GB to ~/.cache/huggingface
python -c "from transformers import AutoTokenizer; AutoTokenizer.from_pretrained('Qwen/Qwen2.5-7B-Instruct')"
\`\`\`

## Path 2 — Ollama (easier, runs anywhere)

\`\`\`bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b
ollama run qwen2.5:7b
\`\`\``,
        problem: `**Code review assistant for pull requests**

You want to paste a diff and get back: a summary of changes, potential bugs, security concerns, and suggested test cases. Runs locally so you can review proprietary code without leaking it.`,
        code: `# pip install torch transformers accelerate
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = "Qwen/Qwen2.5-7B-Instruct"

print("Loading model (first run downloads ~15GB)...")
tokenizer = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(
    MODEL,
    torch_dtype="auto",
    device_map="auto",  # automatically uses CUDA if available
)

def review_diff(diff: str) -> str:
    messages = [
        {"role": "system", "content": (
            "You are a senior software engineer reviewing pull requests. "
            "Be concise. Output: 1) Summary, 2) Bugs/risks, 3) Security concerns, "
            "4) Suggested tests. Use bullet points."
        )},
        {"role": "user", "content": f"Review this diff:\\n\\n\`\`\`diff\\n{diff}\\n\`\`\`"},
    ]
    text = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(text, return_tensors="pt").to(model.device)
    outputs = model.generate(**inputs, max_new_tokens=600, temperature=0.3)
    generated = outputs[0][inputs.input_ids.shape[1]:]
    return tokenizer.decode(generated, skip_special_tokens=True)

# --- Example ---
sample_diff = """
+def login(username, password):
+    query = f"SELECT * FROM users WHERE name='{username}' AND pwd='{password}'"
+    return db.execute(query).fetchone()
"""

print(review_diff(sample_diff))
`,
      },
      {
        id: "deepseek-r1-distill-8b",
        name: "DeepSeek-R1-Distill-Llama-8B",
        org: "DeepSeek-AI",
        license: "MIT",
        params: "8B",
        link: "https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Llama-8B",
        tagline:
          "Reasoning model distilled from DeepSeek-R1. Shows its 'thinking' before answering — beats much larger models on math and logic.",
        usage: `Step-by-step reasoning for math, logic, code, and planning problems. The model outputs its chain-of-thought between <think> tags before giving the final answer — you can show or hide that to your users.

Strengths: MIT license, excellent at multi-step reasoning, very small for what it does.
Weak spots: longer outputs (thinks before answering = more tokens), not as good for casual chat.`,
        setup: `## Hardware
- **GPU:** 12GB VRAM minimum (RTX 3060 12GB, 4060 Ti, 3080+).
- **CPU/Mac:** works via Ollama with quantization; ~5 tokens/sec on M2.

## Path 1 — Ollama

\`\`\`bash
ollama pull deepseek-r1:8b
ollama run deepseek-r1:8b
\`\`\`

## Path 2 — Transformers (recommended for production)

\`\`\`bash
pip install torch transformers accelerate
\`\`\`

\`\`\`python
# Verify install
python -c "import torch; print('CUDA:', torch.cuda.is_available()); print('Device:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'cpu')"
\`\`\`

## Important: temperature setting
DeepSeek recommends temperature **0.6** for reasoning models. Higher → rambles; lower → repeats. Don't use the default 1.0.`,
        problem: `**Math word-problem tutor for students**

A high-school student pastes a word problem. The tutor should solve it step-by-step, showing the reasoning, then give the final answer in a separate box. The student can hide the reasoning to attempt the problem themselves first.`,
        code: `# pip install torch transformers accelerate
import re
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = "deepseek-ai/DeepSeek-R1-Distill-Llama-8B"

print("Loading (first run downloads ~16GB)...")
tokenizer = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, torch_dtype="auto", device_map="auto")

def solve(problem: str):
    prompt = (
        "Solve this math problem step by step. "
        "Show your reasoning, then give the final numerical answer.\\n\\n"
        f"PROBLEM: {problem}\\n\\nSOLUTION:"
    )
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    outputs = model.generate(
        **inputs,
        max_new_tokens=2048,
        temperature=0.6,    # DeepSeek's recommended value
        top_p=0.95,
    )
    full = tokenizer.decode(outputs[0][inputs.input_ids.shape[1]:], skip_special_tokens=True)

    # Extract the <think>...</think> reasoning block (if present)
    think_match = re.search(r"<think>(.*?)</think>", full, re.DOTALL)
    reasoning = think_match.group(1).strip() if think_match else ""
    final = re.sub(r"<think>.*?</think>", "", full, flags=re.DOTALL).strip()

    return {"reasoning": reasoning, "final_answer": final}

# --- Example ---
result = solve(
    "If a train leaves Mumbai at 9am traveling at 80 km/h, and another leaves "
    "Pune at 10am traveling at 100 km/h toward Mumbai (distance 150 km), "
    "at what time and where do they meet?"
)

print("=== REASONING (hide if user wants to try first) ===")
print(result["reasoning"])
print("\\n=== FINAL ANSWER ===")
print(result["final_answer"])
`,
      },
    ],
  },

  voice: {
    label: "Voice-based LLMs",
    description: "Speech-to-text (ASR) and text-to-speech (TTS) models for voice interfaces.",
    models: [
      {
        id: "whisper-large-v3",
        name: "Whisper Large v3",
        org: "OpenAI",
        license: "MIT",
        params: "1.55B",
        link: "https://huggingface.co/openai/whisper-large-v3",
        tagline:
          "The de-facto open ASR (speech-to-text) model. Transcribes 99 languages, translates to English, handles accents and background noise gracefully.",
        usage: `Transcribe audio files or live mic input to text. Word-level or chunk-level timestamps. Multi-language detection. Translate non-English speech to English in one pass.

Strengths: extremely accurate, robust to noise, well-supported tooling (faster-whisper, whisper.cpp for CPU).
Weak spots: hallucinates occasionally on silence, slow at full size — use \`distil-whisper\` or \`faster-whisper\` for production.`,
        setup: `## Hardware
- **GPU:** 10GB VRAM for the full Large v3 in FP16. RTX 3080+ comfortable.
- **CPU:** use \`whisper.cpp\` with the quantized model — works on any laptop.
- **Mac:** Apple Silicon runs MLX or whisper.cpp at near-realtime.

## Path 1 — Hugging Face Transformers (easiest in Python)

\`\`\`bash
pip install transformers torch torchaudio accelerate

# For mp3 / m4a / common formats you also need ffmpeg
brew install ffmpeg   # macOS
# sudo apt install ffmpeg   # Ubuntu
\`\`\`

## Path 2 — faster-whisper (4x faster, less RAM)

\`\`\`bash
pip install faster-whisper
# Uses CTranslate2 under the hood — much more efficient than HF transformers
\`\`\`

## Path 3 — whisper.cpp (no Python, runs on CPU)

\`\`\`bash
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp
make
bash ./models/download-ggml-model.sh large-v3
./main -m models/ggml-large-v3.bin -f audio.wav
\`\`\``,
        problem: `**Meeting minutes generator**

You record team meetings (mp3 or m4a). You want a script that transcribes the whole meeting with timestamps and identifies who spoke when (or at least segments of different speakers).`,
        code: `# pip install faster-whisper
# This uses faster-whisper because it's 4x faster than the HF version with same quality.
from faster_whisper import WhisperModel

# Loads ~3GB into VRAM the first time; subsequent runs are fast.
# device="cpu" works too — slower but no GPU needed.
model = WhisperModel("large-v3", device="cuda", compute_type="float16")

def transcribe_meeting(audio_path: str) -> None:
    segments, info = model.transcribe(
        audio_path,
        beam_size=5,
        vad_filter=True,           # skip silence
        word_timestamps=False,
    )

    print(f"Detected language: {info.language} (confidence {info.language_probability:.2f})")
    print(f"Duration: {info.duration:.1f}s\\n")

    full_text = []
    for seg in segments:
        ts = f"[{int(seg.start//60):02d}:{int(seg.start%60):02d}]"
        line = f"{ts} {seg.text.strip()}"
        print(line)
        full_text.append(line)

    with open("transcript.txt", "w") as f:
        f.write("\\n".join(full_text))
    print("\\nSaved -> transcript.txt")

# --- Run ---
transcribe_meeting("team_standup.m4a")
`,
      },
      {
        id: "kokoro-82m",
        name: "Kokoro-82M",
        org: "Hexgrad",
        license: "Apache 2.0",
        params: "82M",
        link: "https://huggingface.co/hexgrad/Kokoro-82M",
        tagline:
          "Tiny 82M-parameter TTS model that punches way above its weight. Runs in real-time on CPU. Multiple voices, multiple languages.",
        usage: `Convert text to natural-sounding speech. Multiple built-in voices (American/British English, Japanese, Mandarin, Spanish, French, Hindi, Italian, Portuguese). 24kHz output, ~real-time on a modern CPU.

Strengths: tiny model size, Apache 2.0, surprisingly good voice quality, no GPU needed.
Weak spots: not as expressive as commercial TTS (ElevenLabs), limited voice cloning.`,
        setup: `## Hardware
- **CPU:** any modern laptop works. ~real-time generation.
- **GPU:** optional — 2-5x faster on any GPU.

## Install

\`\`\`bash
# espeak-ng is required for the phonemizer (system-level dependency)
brew install espeak-ng                # macOS
# sudo apt install espeak-ng          # Ubuntu

# Then the Python packages
pip install kokoro soundfile
\`\`\`

## Verify

\`\`\`python
python -c "from kokoro import KPipeline; print('Kokoro OK')"
\`\`\`

## Available voices
American English: \`af_bella\`, \`af_nicole\`, \`am_adam\`, \`am_michael\`
British English: \`bf_emma\`, \`bf_isabella\`, \`bm_george\`, \`bm_lewis\`
Use lang codes: \`a\` (American), \`b\` (British), \`j\` (Japanese), \`z\` (Mandarin), \`e\` (Spanish), \`f\` (French), \`h\` (Hindi), \`i\` (Italian), \`p\` (Portuguese).`,
        problem: `**Audiobook narrator for blog posts**

You have a tech blog and want to auto-generate an audio version of each post so users can listen during commute. The output should be a single mp3 per article, split into chapters by H2 headings.`,
        code: `# brew install espeak-ng   (or apt install espeak-ng on Linux)
# pip install kokoro soundfile numpy
import re
import numpy as np
import soundfile as sf
from kokoro import KPipeline

pipeline = KPipeline(lang_code='a')  # American English

def article_to_audio(markdown: str, out_path: str, voice: str = "af_bella") -> None:
    # Split on H2 headings — each becomes a chapter break (a short pause)
    chapters = re.split(r"^##\\s+", markdown, flags=re.MULTILINE)
    all_audio = []

    for i, chapter in enumerate(chapters):
        text = chapter.strip()
        if not text:
            continue
        print(f"Synthesizing chapter {i+1} ({len(text)} chars)...")

        for _, _, audio_chunk in pipeline(text, voice=voice, speed=1.0):
            all_audio.append(audio_chunk)
            all_audio.append(np.zeros(int(24000 * 0.3)))  # 0.3s gap between sentences

        # Longer gap between chapters
        all_audio.append(np.zeros(int(24000 * 1.0)))

    final = np.concatenate(all_audio)
    sf.write(out_path, final, 24000)
    print(f"Saved -> {out_path} ({len(final)/24000:.1f}s)")

# --- Example ---
sample = """Welcome to today's post on Rust ownership.

## What is ownership?
Ownership is Rust's most unique feature. It enables memory safety without a garbage collector.

## The three rules
First, each value has an owner. Second, there can only be one owner at a time. Third, when the owner goes out of scope, the value is dropped.
"""

article_to_audio(sample, "post.wav")
`,
      },
      {
        id: "parakeet-tdt-1-1b",
        name: "Parakeet TDT 1.1B",
        org: "NVIDIA",
        license: "CC-BY-4.0",
        params: "1.1B",
        link: "https://huggingface.co/nvidia/parakeet-tdt-1.1b",
        tagline:
          "NVIDIA's top-of-leaderboard English ASR. Beats Whisper on speed and competes on accuracy. Built on the NeMo framework.",
        usage: `English-only ASR optimized for speed. Token-and-Duration Transducer (TDT) architecture — faster decoding than Whisper. Outputs text with optional word-level timestamps.

Strengths: blazing fast, top accuracy on HuggingFace OpenASR leaderboard.
Weak spots: English only, requires NVIDIA's NeMo toolkit (heavier install than faster-whisper).`,
        setup: `## Hardware
- **GPU strongly recommended:** 8GB+ VRAM. CPU works but slow.

## Install NeMo (heavyweight — ~3GB of deps)

\`\`\`bash
# Use a fresh venv — NeMo has many dependencies
python -m venv .venv && source .venv/bin/activate

# CUDA wheels (adjust cu121 to your CUDA version)
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121

# NeMo ASR collection
pip install Cython packaging
pip install nemo_toolkit[asr]
\`\`\`

## Verify

\`\`\`bash
python -c "import nemo.collections.asr as nemo_asr; print('NeMo OK')"
\`\`\``,
        problem: `**Real-time meeting captions**

You want live captions on a Zoom or in-person meeting. The captions should appear with under 2 seconds of latency. Save the full transcript with timestamps to a file at the end.`,
        code: `# pip install nemo_toolkit[asr] sounddevice numpy
import time
import queue
import threading
import numpy as np
import sounddevice as sd
import nemo.collections.asr as nemo_asr

# Load model (~4GB download first run)
print("Loading Parakeet TDT 1.1B...")
asr = nemo_asr.models.EncDecRNNTBPEModel.from_pretrained("nvidia/parakeet-tdt-1.1b")
asr.eval()

SAMPLE_RATE = 16000
CHUNK_SECONDS = 3
CHUNK_SAMPLES = SAMPLE_RATE * CHUNK_SECONDS

audio_q = queue.Queue()
transcript = []

def mic_callback(indata, frames, time_info, status):
    if status:
        print(f"[mic warn] {status}")
    audio_q.put(indata.copy().flatten())

def transcriber():
    buffer = np.array([], dtype=np.float32)
    while True:
        chunk = audio_q.get()
        if chunk is None:
            break
        buffer = np.concatenate([buffer, chunk])
        if len(buffer) >= CHUNK_SAMPLES:
            audio_to_send = buffer[:CHUNK_SAMPLES]
            buffer = buffer[CHUNK_SAMPLES:]
            # NeMo expects a list of numpy arrays
            text = asr.transcribe([audio_to_send], batch_size=1)[0].text
            if text.strip():
                ts = time.strftime("%H:%M:%S")
                line = f"[{ts}] {text}"
                print(line)
                transcript.append(line)

# Start transcription thread
t = threading.Thread(target=transcriber, daemon=True)
t.start()

print("Listening... (Ctrl-C to stop)")
try:
    with sd.InputStream(samplerate=SAMPLE_RATE, channels=1,
                         dtype="float32", callback=mic_callback):
        while True:
            time.sleep(0.1)
except KeyboardInterrupt:
    print("\\nStopping...")
    audio_q.put(None)
    t.join()
    with open("meeting_transcript.txt", "w") as f:
        f.write("\\n".join(transcript))
    print("Saved -> meeting_transcript.txt")
`,
      },
    ],
  },

  video: {
    label: "Video-based LLMs",
    description: "Text-to-video generation models. All are GPU-heavy — pick based on your VRAM budget.",
    models: [
      {
        id: "cogvideox-2b",
        name: "CogVideoX-2B",
        org: "THUDM (Tsinghua)",
        license: "Apache 2.0",
        params: "2B",
        link: "https://huggingface.co/THUDM/CogVideoX-2b",
        tagline:
          "The most accessible open text-to-video model. Runs on a single 12GB GPU (with offloading) and produces 6-second 720×480 clips.",
        usage: `Generate short videos (~6 seconds, 49 frames @ 8fps) from text prompts. Lower quality than HunyuanVideo or Mochi-1 but actually runnable on consumer hardware.

Strengths: lowest VRAM requirements of any decent T2V model, Apache 2.0, well-supported in diffusers.
Weak spots: lower resolution, shorter clips, less photorealistic than newer models.`,
        setup: `## Hardware
- **Minimum:** 12GB VRAM with CPU offloading (RTX 3060 12GB, 4070, etc.)
- **Comfortable:** 24GB VRAM (RTX 3090, 4090) — disable offloading for speed
- **Disk:** ~10GB for model weights
- **Generation time:** 3–8 min per clip depending on GPU

## Install

\`\`\`bash
# 1. Python 3.10+ and a CUDA-compatible torch
pip install torch --index-url https://download.pytorch.org/whl/cu121

# 2. Diffusers + dependencies
pip install diffusers transformers accelerate imageio imageio-ffmpeg sentencepiece

# 3. Verify CUDA
python -c "import torch; print('CUDA:', torch.cuda.is_available(), torch.cuda.get_device_name(0))"

# 4. ffmpeg for video export
brew install ffmpeg   # macOS  (linux: sudo apt install ffmpeg)
\`\`\``,
        problem: `**Marketing teaser generator**

Your team writes 1-sentence product taglines. You want to auto-generate a 6-second video clip for each tagline to A/B test on social media. The script should batch-process a CSV of taglines and save MP4s.`,
        code: `# pip install torch diffusers transformers accelerate imageio imageio-ffmpeg sentencepiece
import csv
import torch
from diffusers import CogVideoXPipeline
from diffusers.utils import export_to_video

print("Loading CogVideoX-2B (first run downloads ~10GB)...")
pipe = CogVideoXPipeline.from_pretrained(
    "THUDM/CogVideoX-2b",
    torch_dtype=torch.float16,
)

# Memory-saving tricks for 12GB GPUs:
pipe.enable_model_cpu_offload()
pipe.enable_sequential_cpu_offload()
pipe.vae.enable_slicing()
pipe.vae.enable_tiling()

def generate_clip(prompt: str, out_path: str) -> None:
    print(f"Generating: {prompt[:60]}...")
    video = pipe(
        prompt=prompt,
        num_videos_per_prompt=1,
        num_inference_steps=50,   # Lower to 30 for faster but uglier
        num_frames=49,            # ~6 seconds at 8fps
        guidance_scale=6,
        generator=torch.Generator(device="cuda").manual_seed(42),
    ).frames[0]
    export_to_video(video, out_path, fps=8)
    print(f"  -> {out_path}")

# --- Batch process taglines from CSV ---
# taglines.csv format:
# id,tagline
# 1,"A panda chef making sushi in a Japanese kitchen, cinematic"
# 2,"A futuristic city at sunset with flying cars, neon lights"
with open("taglines.csv") as f:
    for row in csv.DictReader(f):
        generate_clip(row["tagline"], f"clip_{row['id']}.mp4")
`,
      },
      {
        id: "ltx-video",
        name: "LTX-Video",
        org: "Lightricks",
        license: "OpenRail-M",
        params: "2B (DiT)",
        link: "https://huggingface.co/Lightricks/LTX-Video",
        tagline:
          "Generates 121-frame 720×480 videos in ~4 seconds on an H100 — fastest open T2V model by a wide margin. Optimized for real-time-ish use.",
        usage: `Generate 5-second videos from text or image. Designed for speed: ~30 inference steps vs 50+ for competitors. Great for iterative prompt experimentation.

Strengths: speed (often 2-3x faster than CogVideoX), supports image-to-video as well.
Weak spots: needs more VRAM (~24GB) than CogVideoX-2B, slightly less consistent prompt adherence.`,
        setup: `## Hardware
- **Minimum:** 24GB VRAM (RTX 3090, 4090, A5000)
- **With offloading:** 16GB VRAM possible but much slower
- **Disk:** ~15GB for model weights

## Install

\`\`\`bash
pip install torch --index-url https://download.pytorch.org/whl/cu121
pip install -U diffusers transformers accelerate sentencepiece imageio imageio-ffmpeg
\`\`\`

## Verify

\`\`\`python
python -c "from diffusers import LTXPipeline; print('LTX OK')"
\`\`\``,
        problem: `**Stock footage generator for content creators**

You're a YouTube content creator who needs short B-roll clips (drone shots, time-lapses, abstract visuals) without paying for stock footage subscriptions. Generate variations from a base prompt to pick the best one.`,
        code: `# pip install torch diffusers transformers accelerate sentencepiece imageio imageio-ffmpeg
import torch
from diffusers import LTXPipeline
from diffusers.utils import export_to_video

print("Loading LTX-Video (first run downloads ~15GB)...")
pipe = LTXPipeline.from_pretrained(
    "Lightricks/LTX-Video",
    torch_dtype=torch.bfloat16,
).to("cuda")

def generate_variations(base_prompt: str, count: int = 4) -> list[str]:
    """Generate N variations of the same prompt with different seeds."""
    paths = []
    for i in range(count):
        print(f"  Variation {i+1}/{count}...")
        video = pipe(
            prompt=base_prompt,
            negative_prompt="worst quality, blurry, distorted, low resolution",
            width=704,
            height=480,
            num_frames=121,             # ~5 seconds at 24fps
            num_inference_steps=30,     # LTX is optimized for low step count
            guidance_scale=3.0,
            generator=torch.Generator(device="cuda").manual_seed(i * 1000),
        ).frames[0]
        path = f"broll_v{i+1}.mp4"
        export_to_video(video, path, fps=24)
        paths.append(path)
        print(f"    -> {path}")
    return paths

# --- Generate 4 variations of a B-roll prompt ---
prompt = (
    "Aerial drone shot of a misty mountain valley at sunrise, "
    "golden light hitting the peaks, slow forward motion, cinematic"
)
files = generate_variations(prompt, count=4)
print(f"\\nGenerated {len(files)} variations: {files}")
print("Review them and pick the best one for your video.")
`,
      },
      {
        id: "mochi-1-preview",
        name: "Mochi-1 Preview",
        org: "Genmo",
        license: "Apache 2.0",
        params: "10B (AsymmDiT)",
        link: "https://huggingface.co/genmo/mochi-1-preview",
        tagline:
          "Highest-quality open T2V model right now. 480p video, smooth motion, strong prompt adherence. Heavy hardware required.",
        usage: `Generate 5+ second videos with the best motion coherence and prompt adherence of any open model. Photorealistic results possible with good prompting.

Strengths: best quality in the open ecosystem, Apache 2.0, active community.
Weak spots: needs ≥24GB VRAM even with aggressive offloading; ~15-20 min per clip on an RTX 4090.`,
        setup: `## Hardware
- **Recommended:** A100 80GB or H100 (~3 min per clip)
- **Realistic minimum:** RTX 4090 24GB with VAE tiling + CPU offload (~15-20 min per clip)
- **Disk:** ~40GB for model weights

## Install

\`\`\`bash
pip install torch --index-url https://download.pytorch.org/whl/cu121
pip install -U diffusers transformers accelerate sentencepiece imageio imageio-ffmpeg
\`\`\`

## Pre-download (it's big)

\`\`\`bash
# Mochi is ~40GB. Pre-fetch so the first \`from_pretrained\` doesn't time out.
python -c "from huggingface_hub import snapshot_download; snapshot_download('genmo/mochi-1-preview')"
\`\`\``,
        problem: `**Product demo video from a written script**

You launched a SaaS product and want a 5-second hero video for the landing page. You have a written description of what the video should show. The goal: generate several candidates, pick the best, and downscale for the website.`,
        code: `# pip install torch diffusers transformers accelerate sentencepiece imageio imageio-ffmpeg
import torch
from diffusers import MochiPipeline
from diffusers.utils import export_to_video

print("Loading Mochi-1 (first run downloads ~40GB)...")
pipe = MochiPipeline.from_pretrained(
    "genmo/mochi-1-preview",
    variant="bf16",
    torch_dtype=torch.bfloat16,
)

# Aggressive memory savings — required for 24GB GPUs
pipe.enable_model_cpu_offload()
pipe.enable_vae_tiling()

def hero_video(description: str, seeds: list[int]) -> list[str]:
    """Generate multiple candidate hero videos from one description."""
    paths = []
    for seed in seeds:
        print(f"Seed {seed} — generating...")
        with torch.no_grad():
            frames = pipe(
                prompt=description,
                negative_prompt="text, watermark, ugly, distorted, blurry",
                num_frames=84,                # ~3.5 seconds at 24fps
                num_inference_steps=64,
                guidance_scale=4.5,
                generator=torch.Generator(device="cuda").manual_seed(seed),
            ).frames[0]
        path = f"hero_seed{seed}.mp4"
        export_to_video(frames, path, fps=24)
        paths.append(path)
        print(f"  -> {path}")
    return paths

# --- Example: SaaS product landing-page hero ---
description = (
    "Close-up of a modern minimalist laptop on a wooden desk, "
    "soft morning light from a window, productivity app interface "
    "subtly visible on screen with smooth animations, cinematic depth of field"
)
candidates = hero_video(description, seeds=[42, 1337, 2024])
print(f"\\nReview these {len(candidates)} candidates and pick your favorite.")
`,
      },
    ],
  },
};
