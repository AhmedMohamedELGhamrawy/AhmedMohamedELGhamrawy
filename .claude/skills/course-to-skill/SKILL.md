---
name: course-to-skill
description: Study a video course (lesson videos, audio, transcripts or subtitles) the way a student would — transcribe every lesson, look at the screen at the moments that matter, take structured notes — then distill what was learned into one or more reusable Claude Skills and test them on real tasks. Use when the user wants an agent to "watch", "study", "learn from" or "ذاكر" a course, turn a course into skills / skill files, or build expertise from course videos, Skool / Udemy / YouTube lessons, webinars or recorded trainings.
---

# Course → Skill

Turn a course into practical, tested Skills. The goal is not a summary of the
course: it is a Skill that makes Claude *do the work* the way the course
teaches, with the course's procedures, settings, prompts and pitfalls.

Work in five phases. Tell the user which phase you are in; check in with them
at the end of phases 1, 3 and 5.

## Phase 1 — Get the material

Ask (once, briefly) only for what you can't infer:
- **Where the lessons are.** In order of preference:
  1. Transcripts / subtitles (.srt, .vtt, .txt) — fastest; still ask for videos
     if the course is very visual (UI tools, design, code on screen).
  2. Video/audio files in a local folder, or a Google Drive folder (download
     with the Google Drive tools into a scratch folder).
  3. A course platform the user is logged into (Skool, Udemy, …): only through
     the user's own browser (Claude in Chrome on their machine). Never ask for
     their password in chat.
- **That they are enrolled / own the material.** Skills are for their own use;
  never republish course content.
- **What the Skill is for** — what tasks should it make Claude better at? This
  drives what to extract.

Name files so they sort in course order (`01_…`, `02_…`); use sub-folders per
section if the course has sections.

## Phase 2 — Process every lesson

```bash
pip install -q faster-whisper          # once; ffmpeg must be installed
python3 scripts/process_lessons.py <videos_dir> <work_dir>/lessons --lang ar --model medium
```

- `--lang ar` / `--lang en`: set it — auto-detection is unreliable on short
  or noisy clips. Mixed Arabic/English courses: use the main spoken language.
- `--model`: `small` is fast and fine for clear English; use `medium` (or
  `large-v3` if time allows) for Arabic or Egyptian dialect.
- Re-running skips finished lessons, so long courses can run in the
  background and be resumed.
- Output per lesson: `transcript.md` (timestamped), `frames/tMMMMs.jpg`
  (screenshots at screen changes + at least every 20 s), `meta.json`.
  Plus `course_map.md` for the whole course.

Show the user the course map (sections, lesson count, total time) and agree
on scope — e.g. skip intros, live-call recordings, community/level sections.

### Website mode (studying straight from the course site)

Use this when the user wants the agent to study from the course website
(Skool, Udemy, Teachable, an instructor's own site …) through their own
logged-in Chrome (Claude in Chrome tools, `mcp__claude-in-chrome__*`; read the
chrome-browser skill first). The user logs in themselves; never type or ask
for their password.

1. **Map the course.** Open the course page in a new tab, expand every
   section, and write `<work_dir>/lessons/course_map.md` (section, lesson
   title, length, lesson URL). Show it to the user and agree on scope.
2. **Per lesson**, open the lesson URL and save into
   `<work_dir>/lessons/<NNN>_<slug>/`:
   - **Transcript — prefer the platform's own.** Look for a Transcript /
     Captions / CC panel (Udemy: "Transcript" button under the player;
     Skool: often a Loom/YouTube/Vimeo embed with its own transcript or CC).
     Read the panel text with timestamps into `transcript.md`. If the page has
     a text lesson / description / attached resources, save those too.
   - **No transcript available:** play the video and turn on captions if any,
     reading them as it plays; otherwise tell the user this lesson needs the
     video file (or audio) for Whisper, and move on.
   - **Screen:** seek the player to the moments the transcript refers to the
     screen (UI, settings, prompts, code, slides) and take screenshots; save
     them as `frames/tMMMMs.jpg` with the timestamp. Also take one every ~1–2
     minutes for visual lessons. Copy exact on-screen values into notes.
3. Keep a progress line in `<work_dir>/progress.md` (last lesson done) so the
   run can stop and resume in a later session.
4. Go through lessons at a normal pace — don't hammer the site, don't
   download or rip protected video streams, and stop if the site shows a
   rate-limit or abuse warning.

Then continue with Phase 3 exactly as with files.

## Phase 3 — Study (notes per section)

For each section, read the transcripts in order and write
`<work_dir>/notes/<NN>_<section>.md`. **Look at frames** whenever the
speaker refers to the screen ("as you can see", "click here", "this setting",
code, prompts, node configs, UI) or when the transcript alone is ambiguous —
open the frame whose timestamp is closest. Copy exact values from the screen:
prompts, parameters, settings, code, model names.

Each notes file:

```markdown
# <Section>
## Concepts        — the mental model, in your own words (short)
## Procedures      — numbered, step-by-step, exact settings/values
## Prompts & code  — verbatim where it matters, with what each part does
## Rules of thumb  — the instructor's heuristics and "always/never"s
## Pitfalls        — mistakes shown or warned about, and the fix
## Examples        — worked examples (input → what was done → result)
## Sources         — lesson + timestamp for every non-obvious claim
```

For courses over ~2 hours, split sections across parallel subagents (e.g. 3
agents, each with a contiguous block of sections) — give each the work_dir,
its sections, and the notes template above. Then read all notes yourself.

At the end of the phase, tell the user the main capabilities the course
covers and propose the Skill(s): one Skill per coherent capability the user
will actually ask for (e.g. "ai-image-prompts", "ugc-ad-videos"), not one
per section.

## Phase 4 — Write the Skill(s)

Follow the skill-creator conventions. Per Skill:

```
<skill-name>/
├── SKILL.md            # < 500 lines: when to use, core workflow, key rules
└── references/         # detail loaded only when needed
    ├── procedures.md   # full step-by-step recipes
    ├── prompts.md      # prompt templates / code / settings tables
    └── pitfalls.md     # troubleshooting
```

- `description` in the frontmatter decides when the Skill triggers: say what
  it does AND the phrases/situations that should trigger it.
- Write instructions, not a course summary: imperative, decision-oriented
  ("If the product has text on it, use X; otherwise Y"), with the *why*.
- Keep the instructor's concrete values (settings, prompt structures,
  ratios, durations). Drop filler, motivation and sales talk.
- Don't paste transcripts. Short verbatim prompts/code are fine.
- Note tool/model versions the course used — they go stale; tell Claude to
  check the current options when a value no longer exists.

## Phase 5 — Test and improve

A Skill is done only when it measurably helps.

1. Write 2–4 realistic test tasks — the kind the user will ask for.
2. Write a short rubric per task from the course (what a student who
   followed the course would do / produce). Score 0–10 per criterion.
3. Run each task twice with subagents: **with** the Skill and **without**.
   Grade both against the rubric. Show the user the comparison.
4. Fix what the Skill missed (usually: a missing procedure step, vague
   trigger description, or a rule buried in references). Re-test. Stop when
   the with-Skill run meets the rubric (target ≥ 9/10) or after 3 rounds,
   and tell the user which criteria still fall short.

**Practical tests that cost money** (generating images/videos on Kie.ai,
paid APIs): get the user's OK and a budget cap first, check the price list,
and keep a running cost tally. API keys go through the credential form,
never in chat. The user is the final judge of quality — show them outputs.

## Deliver

Save Skills under `.claude/skills/<skill-name>/` in the user's repo (or
where they ask), commit, and give the user: the Skill names, what each does,
test scores before/after, and anything from the course that was out of scope.
Delete downloaded videos and frames from scratch space when done unless the
user wants them kept.
