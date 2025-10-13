# SynthVision Arena Portal (SVAAPP)

A portal created for a college fest competition, SynthVision Arena, enabling team-based image generation using the Runware AI API. This app is designed for secure, limited-use access by registered teams, tracking usage and providing a cyberpunk-themed UI.

**Live Demo:** [svaapp.vercel.app](https://svaapp.vercel.app)

---

## Features

- **Team Authentication:** Each team logs in using a unique Team ID, validated against a registry (`teams.json`).
- **Image Generation Terminal:** Teams can generate images through prompts, using the Runware API, with strict allowance limits per team.
- **Usage Tracking:** Once a team reaches their image quota (30 images), their session is terminated and marked as used in both Vercel KV storage and the registry.
- **Cyberpunk UI:** Neon-themed responsive interface using Tailwind CSS and custom fonts.
- **Robust Backend:** Serverless API endpoints (`api/generate.js`, `api/check.js`, `api/use.js`) with strong error handling and exponential backoff for reliability.

---

## Directory Structure

- `index.html` — Team login portal.
- `portal.html` — Image generation terminal for authenticated teams.
- `limit.html` — Limit reached/session terminated screen.
- `script.js` — Frontend utilities (fetch with retry, message display).
- `api/` — Serverless backend endpoints:
  - `generate.js` — Handles image generation requests via Runware AI.
  - `check.js` — Checks if a Team ID is valid and its usage status.
  - `use.js` — Marks a Team ID as used after quota exhaustion.
- `teams.json` — Registry of allowed Team IDs and usage flags.

---

## Usage

1. **Login:** Enter your Team ID at [index.html](https://svaapp.vercel.app/index.html).
2. **Session:** Access [portal.html](https://svaapp.vercel.app/portal.html) for image generation. Each team can generate up to 30 images.
3. **Session End:** Upon reaching the quota, redirected to [limit.html](https://svaapp.vercel.app/limit.html) and marked as used.

---

## Tech Stack

- **Frontend:** HTML, Tailwind CSS, Vanilla JS
- **Backend:** Node.js (Vercel Serverless Functions)
- **Storage:** Vercel KV for usage flags, local `teams.json` for registry
- **API:** [Runware AI Image Inference](https://api.runware.ai/)
- **Deployment:** [Vercel](https://vercel.com/)

---

## Setup & Development

1. Clone the repo:
    ```bash
    git clone https://github.com/daksha-dev/SVAAPP.git
    ```
2. Install dependencies:
    ```bash
    npm install
    ```
3. Configure environment:
    - Add your Runware API key to environment variables (`RUNWARE_API_KEY`).
    - Deploy to Vercel for serverless function support.

---

## Acknowledgements

Created for the SynthVision Arena college fest. Inspired by cyberpunk design, secure team-based access, and modern serverless architectures.

---

## License

This project is for educational and event purposes. No license specified.
