/**
 * ─────────────────────────────────────────────────────────────
 *  ALL the site's text lives here. Edit this file, nothing else.
 * ─────────────────────────────────────────────────────────────
 */

export type Project = {
  id: string
  name: string
  /** one-liner shown on the 3D card + lists */
  tagline: string
  description: string
  highlights: string[]
  stack: string[]
  links: { label: string; href: string }[]
  /** shroud colour of the expansion card in 3D */
  color: string
  year: string
  /** honest status line — nothing here pretends to be in production */
  status: string
  /** optional prize / recognition, shown as a medal on the 3D card */
  award?: string
  featured?: boolean
}

export type JourneyEntry = {
  date: string
  title: string
  place: string
  description: string
  /** shown like a git commit type */
  kind: 'feat' | 'fix' | 'release' | 'chore' | 'init' | 'award'
}

export const profile = {
  name: 'Ahmed Salhi',
  shortName: 'AHMED',
  handle: 'ahmed',
  title: 'Software Engineer',
  level: 'Junior · Generalist',
  // your city / country (leave '' to hide)
  location: '',
  /** your photo in public/ — a monogram is shown if the file is missing */
  photo: '/me.jpg',
  /** shown on the little TFT screen on the board (4:5 portrait, e.g. 512×640) */
  screenPhoto: '/smartsdg.jpg',
  tagline: 'I build things end to end, from satellite data and AI models to the app in a farmer’s hand.',
  bio: [
    "I'm a junior software engineer who likes owning the whole stack: mobile and web front-ends, APIs and databases, ML inference services, and the LLM agents that tie them together.",
    'My best work so far is AgriSmart, an Arabic-first farm companion that combines Sentinel-2 satellite data, plant-disease models and weather forecasts. It won 2nd place at the SmartSDG Hackathon.',
    "I care about honest software: measuring before claiming, and saying what a model can't see. None of my projects is in production yet. They're open on GitHub, and I'm looking for a team where the next one ships.",
  ],
  features: [
    'Full-stack: React Native / React, Node.js, Python APIs, PostgreSQL',
    'Applied AI: LLM agents (LangGraph), RAG, TFLite vision models, evaluation',
    'Remote sensing: Sentinel-2 NDVI time series for real farm plots',
    'Containers & Linux: Docker, Compose, cloud deploys',
    'Bilingual products: Arabic / French / English',
  ],
  /** the joke "absolute maximum ratings" table on the About datasheet */
  ratings: [
    { param: 'Coffee intake', value: '4 cups / day', note: 'exceeding may cause refactors' },
    { param: 'Projects deployed to prod', value: '0', note: 'see `graveyard` in the terminal' },
    { param: 'Hackathon podiums', value: '1 🥈', note: 'SmartSDG, with AgriSmart' },
    { param: 'Languages spoken by my apps', value: '3', note: 'ar · fr · en' },
  ],

  skills: {
    Languages: ['Python', 'JavaScript', 'TypeScript', 'SQL', 'Bash'],
    'Mobile & Web': ['React Native', 'Expo', 'React', 'Three.js', 'HTML/CSS'],
    Backend: ['Node.js', 'Express', 'FastAPI', 'Flask', 'REST APIs'],
    Data: ['PostgreSQL', 'SQLite', 'Chroma'],
    'AI / ML': ['LangGraph', 'LangChain', 'RAG', 'Ollama', 'Claude API', 'TensorFlow Lite', 'Sentinel-2 / NDVI'],
    'DevOps & Tools': ['Docker', 'Docker Compose', 'Git', 'Linux', 'Render'],
  } as Record<string, string[]>,

  projects: [
    {
      id: 'agrismart',
      name: 'AgriSmart',
      featured: true,
      award: '2nd place · SmartSDG Hackathon',
      tagline: 'Satellite + AI farm companion for Tunisian farmers',
      description:
        "An Arabic-first (and French) mobile app for small farmers. A 30-second farm profile drives daily forecast-based advice (disease risk, spray windows, irrigation), plus a photo diagnosis that is honest about what the model can't see. For the SmartSDG Hackathon I added a satellite loop: Sentinel-2 flags vegetation that is weaker than the same weeks of earlier years, and the farmer is asked to photograph a leaf so the diagnosis can look for the cause. The satellite sees, the farmer confirms.",
      highlights: [
        '🥈 2nd place at the SmartSDG Hackathon (AI + satellite + data)',
        "Sentinel-2 greenness compared with the same weeks of every year since 2017, read only inside the farmer's own plot, drawn on the real satellite picture",
        'Photo diagnosis for 16 crops: Pl@ntNet plus my own MobileNetV2 / TFLite model; crop-aware ranking and test-time averaging took field accuracy from 31% to 51%',
        'Three services: Expo app, Express + PostgreSQL API, Flask + TFLite inference, with Open-Meteo weather alerts, an offline photo queue and Arabic/French read-aloud',
        '180+ automated tests across the app and the backend',
      ],
      stack: ['React Native', 'Expo', 'Node.js', 'Express', 'PostgreSQL', 'Flask', 'TFLite', 'Sentinel-2'],
      links: [{ label: 'GitHub', href: 'https://github.com/ahmedsalhi55/agrismart' }],
      color: '#3fb27f',
      year: '2026',
      status: 'Not deployed · code on GitHub',
    },
    {
      id: 'careerai',
      name: 'CareerAI',
      tagline: 'Multi-agent study & career advisor',
      description:
        'A student describes a goal ("I want to become an ML engineer"), uploads a CV or pastes LinkedIn text, and gets back a profile, a skill-gap analysis based on real job postings, courses with links, matching jobs and a week-by-week roadmap, in French or English. The same 4 specialist agents are orchestrated by 6 different architectures, and I measured all of them.',
      highlights: [
        '4 specialist agents (profile, job market, courses, roadmap) over 7 sources: job APIs, RAG over course catalogs, GitHub API, a CV parser, web search',
        '6 LangGraph architectures (baseline, supervisor, handoffs, router, skills, hybrid) compared over 120 runs with an LLM judge plus automatic grounding checks',
        'Final hybrid architecture: 100% of requested parts present, 100% of links grounded in tool results, open course gaps cut from 5 to 1',
        'Runs locally and for free on Ollama (a 4B model on a 6 GB laptop GPU), with human-in-the-loop confirmations and SQLite checkpoints',
      ],
      stack: ['Python', 'LangGraph', 'Ollama', 'Chroma', 'Streamlit', 'SQLite'],
      links: [{ label: 'GitHub', href: 'https://github.com/ahmedsalhi55/careerai' }],
      color: '#7c5cff',
      year: '2026',
      status: 'University project · code on GitHub',
    },
    {
      id: 'docker-log-analyzer',
      name: 'Docker Log Analyzer',
      tagline: 'Container errors, explained by an LLM',
      description:
        'A small web app that lists your Docker containers, reads the last 500 log lines, keeps only the error lines with their context, and asks an LLM (Claude, or a local Ollama model) to explain each error, its likely cause and numbered fixes.',
      highlights: [
        'Talks to Docker through the socket; keeps errors and tracebacks with surrounding lines so stack traces stay readable',
        'Pluggable LLM: Claude by default, or a free local Ollama model',
        'Includes a demo container that crashes on purpose, so you always have something to debug',
        'One-command setup with Docker Compose',
      ],
      stack: ['Python', 'FastAPI', 'Docker SDK', 'Claude API', 'Ollama'],
      links: [{ label: 'GitHub', href: 'https://github.com/ahmedsalhi55/docker-log-analyzer' }],
      color: '#2f8cff',
      year: '2026',
      status: 'Code on GitHub',
    },
  ] as Project[],

  journey: [
    // newest first — each of the 4 RAM sticks holds one entry
    {
      date: 'Nov 2026',
      title: '2nd place: SmartSDG Tunisia National Hackathon',
      place: 'City of Sciences, Tunis · team AgriSmart',
      description: 'AI & satellite data for the Sustainable Development Goals (24–25 Nov 2026). Pitched "the satellite sees, the farmer confirms": Sentinel-2 anomalies confirmed by farmer photos, with AI suggestions kept apart from ground truth.',
      kind: 'award',
    },
    {
      date: 'Nov 2026',
      title: 'Built CareerAI',
      place: 'University project (multi-agent systems)',
      description: '4 agents, 6 architectures, 120 evaluation runs. Picked the final design from the numbers, not from a hunch.',
      kind: 'feat',
    },
    {
      date: 'Nov 2026',
      title: 'Built Docker Log Analyzer',
      place: 'Side project',
      description: 'Because reading 500 lines of container logs at midnight should come with an explanation.',
      kind: 'feat',
    },
    {
      date: 'Feb 2026',
      title: 'git init AgriSmart',
      place: 'Personal project → 2.0',
      description: 'Started as a plant-disease classifier; grew into a three-service farm companion with weather, satellite and a synced farm notebook.',
      kind: 'init',
    },
  ] as JourneyEntry[],

  contact: {
    email: 'ahmedsalhi552004@gmail.com',
    github: 'https://github.com/ahmedsalhi55',
    linkedin: 'https://www.linkedin.com/in/ahmed-salhi-188405298/',
    cv: '', // e.g. '/cv.pdf' (put the file in /public) — '' hides the button
  },
}

export type Profile = typeof profile
