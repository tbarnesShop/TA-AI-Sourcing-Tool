# Talent Scout - AI Sourcing Platform

Hackday project for AI-powered talent sourcing. Hosted on Quick.

**Live site:** https://hd-tb1.quick.shopify.io/

---

## Deploy to Quick (run after any code changes)

Quick does **not** use GitHub. Deploy from your machine.

**Here is the code to deploy:**
```bash
cd /Users/tbarnes/src/github.com/talent-scout && quick deploy . hd-tb1
```
Type **`y`** when asked to overwrite. Then refresh https://hd-tb1.quick.shopify.io/

**First time only:** `npm install -g @shopify/quick` if you don't have the CLI.

**Alternative:** Go to [quick.shopify.io](https://quick.shopify.io/) and drag-and-drop the project folder contents.

## Local Development

```bash
cd /Users/tbarnes/src/github.com/talent-scout
quick serve
# Opens at http://talent-scout.quick.localhost:1337 with full API access
```

## Project Structure

```
talent-scout/
├── index.html          # Main application (single-file, Stage 1)
├── logo.png            # App logo
├── QUICK_LEARNINGS.md  # Quick platform research & patterns
├── AGENTS.md           # AI context for Cursor/Claude
├── CLAUDE.md           # AI context for Cursor/Claude
└── README.md           # This file
```

## Note

This repo was cloned from the original `talent-scout` Quick site. We deploy to **`hd-tb1`** to avoid overwriting the original at `talent-scout.quick.shopify.io`.
