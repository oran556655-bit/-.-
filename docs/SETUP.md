# Career-Ops Setup Guide

## Prerequisites

- Node.js 18 or later
- npm
- Claude Code CLI (`npm install -g @anthropic-ai/claude-code`) or another supported AI CLI
- Git

## Installation

### 1. Clone and Install

```bash
git clone https://github.com/oran556655-bit/-.-
cd -.--
npm install
npx playwright install chromium
```

### 2. Validate Setup

```bash
npm run doctor
```

This checks Node.js version, dependencies, Playwright, and all required config files.

## Configuration

### 3. Your CV

Create `cv.md` in the project root with your CV in markdown. This is the single source of truth for all generated CVs. You can also ask Claude to help you write it.

### 4. Profile Config

```bash
cp config/profile.example.yml config/profile.yml
```

Edit `config/profile.yml` with your:
- Name, email, and contact details
- Target roles and archetypes
- Compensation targets
- Location and visa status

### 5. Portal Scanner Config

```bash
cp templates/portals.example.yml portals.yml
```

Edit `portals.yml` to customize:
- `search_queries` — keywords for broad search across Greenhouse, Ashby, Lever
- `tracked_companies` — specific companies to monitor directly
- `title_filter` — keywords to include/exclude in results

### 6. Personalization (Optional but Recommended)

Claude will automatically create `modes/_profile.md` from the template on first run. This file is YOURS — never auto-updated. It contains:
- Your archetypes and framing
- Negotiation scripts
- Location policy
- Proof points mapping

Ask Claude to customize it for you after setup is complete.

## Usage

### Start Claude Code

```bash
claude
```

### Available Commands

Once in Claude Code, use the `/career-ops` skill:

```
/career-ops                    → Show all commands
/career-ops {URL or JD text}   → Full auto-pipeline
/career-ops scan               → Scan portals for new offers
/career-ops pipeline           → Process pending URLs
/career-ops pdf                → Generate ATS-optimized CV
/career-ops tracker            → View application status
```

### Adding Offers to the Pipeline

You can add job URLs to `data/pipeline.md` manually:

```markdown
## Pendientes
- [ ] https://jobs.ashbyhq.com/company/job-id
- [ ] https://job-boards.greenhouse.io/company/jobs/12345
```

Then run `/career-ops pipeline` to evaluate them all.

## Utility Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `doctor.mjs` | `npm run doctor` | Validate setup |
| `verify-pipeline.mjs` | `npm run verify` | Check pipeline integrity |
| `normalize-statuses.mjs` | `npm run normalize` | Fix non-canonical statuses |
| `dedup-tracker.mjs` | `npm run dedup` | Remove duplicates |
| `merge-tracker.mjs` | `npm run merge` | Merge batch additions |
| `generate-pdf.mjs` | `npm run pdf` | Generate PDF (manual) |
| `cv-sync-check.mjs` | `npm run sync-check` | Validate setup consistency |
| `update-system.mjs` | `npm run update:check` | Check for updates |

## Directory Structure

After setup, your project should look like:

```
career-ops/
├── cv.md                        ← YOUR CV (create this)
├── config/profile.yml           ← YOUR profile (create this)
├── portals.yml                  ← YOUR portal config (create this)
├── modes/_profile.md            ← YOUR customization (auto-created)
├── data/
│   ├── applications.md          ← YOUR tracker (auto-created)
│   └── pipeline.md              ← YOUR URL inbox (auto-created)
├── reports/                     ← YOUR evaluation reports (auto-created)
└── output/                      ← YOUR PDFs (auto-created)
```

## Updates

Career-ops checks for upstream updates on each session start. To manually check:

```bash
npm run update:check
```

To apply an update (only touches system files, never your data):

```bash
npm run update
```

To rollback:

```bash
npm run rollback
```

See `DATA_CONTRACT.md` for the full list of what gets updated vs. what stays yours.
