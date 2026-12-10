# Mergington High School Extracurricular Activities

[![MLH Global Hack Week](https://img.shields.io/badge/MLH-Global%20Hack%20Week-blue)](https://ghw.mlh.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Node%2026-3178C6)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

A full-stack TypeScript web application for **Mergington High School's Extracurricular Activities**, built for the **Getting Started with Copilot** challenge during **MLH Global Hack Week: Open Source Week (December 2026)**.

## Features

- **Activity Catalog**: Browse clubs across Intellectual, Sports, and Arts categories with schedules, descriptions, and real-time capacity tracking.
- **Duplicate-Safe Registration**: Validates Mergington student email format, prevents duplicate sign-ups, enforces room capacity limits, and supports instant unregistration.
- **Interactive Web Portal**: Responsive card grid with category filtering, keyword search, participant lists, and accessible client-side form validation.
- **Preconfigured Codespace**: Ready-to-run `.devcontainer/devcontainer.json` with GitHub Copilot extensions and auto-forwarded port `3000`.
- **Zero-Dependency Runtime**: Powered by native Node.js TypeScript execution and `node:test` integration tests.

## Quick Start

```bash
# Run unit and HTTP API integration tests
npm test

# Launch the web portal on http://localhost:3000
npm start
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/activities` | List activities (supports `?category=` and `?q=` filters) |
| `POST` | `/api/activities/:slug/signup` | Register a student email (`{ "email": "alex@mergington.edu" }`) |
| `DELETE` | `/api/activities/:slug/signup` | Unregister a student email (`?email=alex@mergington.edu`) |
