# OpenClaw Dashboard

A local React dashboard for monitoring your OpenClaw workspace.

## Quick Start

```bash
# Install server dependencies
cd server
npm install

# Start the API server
npm start

# In another terminal, install client dependencies
cd ../client
npm install

# Start the React dev server
npm run dev
```

## Features

- **Projects View:** Browse all projects with status and quick links
- **Evolver View:** (Coming soon) Monitor evolver runs and changes
- **Memory View:** (Coming soon) Browse memory files and daily notes
- **System View:** (Coming soon) Check system health and cron status

## Architecture

- **Frontend:** React 18 + Vite + Tailwind CSS (port 3000)
- **Backend:** Express.js API (port 3001)
- **Data:** Reads from local file system

## Development

The dashboard is built in daily cycles:
- **9 AM:** Plan mode - Design next feature
- **1 PM:** Execute mode - Build the feature
- **7 PM:** Review mode - Test and document
