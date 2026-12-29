<p align="center">
  <img src="docs/images/readme/icon.svg" width="132" alt="Bun RAG Stack icon">
</p>

<h1 align="center">Bun RAG Stack</h1>

<p align="center">
  Ask questions about local Markdown files from a browser or a JSON API.
</p>

<p align="center">
  <img alt="Bun 1.3+" src="https://img.shields.io/badge/Bun-1.3%2B-171923?logo=bun&amp;logoColor=white">
  <img alt="Language TypeScript" src="https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript&amp;logoColor=white">
  <img alt="Storage ChromaDB" src="https://img.shields.io/badge/Storage-ChromaDB-9C4221">
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/License-MIT-228363"></a>
</p>

## The idea

A folder of notes can be too large to send with every question. Index the Markdown once, retrieve the passages that match a question, and give those passages to a model as context. The same Bun server handles the browser and API requests.

```text
Markdown → chunks → ChromaDB
Question → matching chunks → model → answer
```

## Architecture

`rag-preprocessing` reads Markdown files from `rag-preprocessing/data`, creates a Chroma collection, and sends batches to `rag-server`. The server chunks and embeds documents in Chroma, exposes a JSON API, and uses an OpenAI-compatible completion endpoint to generate grounded answers. A small React client is served from the same Bun process.

## Prerequisites

- [Bun](https://bun.sh) 1.3 or newer
- A running ChromaDB instance
- A running OpenAI-compatible completion endpoint; the default configuration targets [llama.cpp](https://github.com/ggml-org/llama.cpp)'s `llama-server`

Start Chroma with Podman or Docker from the repository root:

```bash
podman run --rm -v "$(pwd)/config.yaml:/config.yaml" -p 8000:8000 chromadb/chroma
```

Start `llama-server` with a local GGUF model:

```bash
llama-server -m /absolute/path/to/model.gguf --port 8080
```

## Quick start

Install and start the API/UI:

```bash
cd rag-server
bun install
bun run dev
```

> [!WARNING]
> Each ingestion run recreates the `testing` collection. Use a disposable collection for this walkthrough.

In a second terminal, add Markdown files beneath `rag-preprocessing/data`, then ingest them:

```bash
cd rag-preprocessing
bun install
bun run index.ts
```

The server is available at `http://localhost:3000`.

## Configuration

All services have sensible local defaults. Override them with environment variables when required:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Bun server port |
| `CHROMA_HOST` | `localhost` | ChromaDB host |
| `CHROMA_PORT` | `8000` | ChromaDB port |
| `LLM_BASE_URL` | `http://localhost:8080/v1` | OpenAI-compatible API base URL |
| `LLM_MODEL` | `local-model` | Model sent to the compatible endpoint |
| `LLM_API_KEY` | unset | Optional bearer token for hosted endpoints |
| `LLM_TIMEOUT_MS` | `60000` | Completion request timeout in milliseconds |

## API

Every endpoint returns `{ "success": boolean, "data"?: ... }`; failures include an `error` and, where useful, a `message`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/client/heartbeat` | Check ChromaDB connectivity |
| `POST` | `/api/collections` | Create a collection (idempotent) |
| `GET` | `/api/collections?collectionName=name` | Get a collection |
| `DELETE` | `/api/collections` | Delete a collection |
| `POST` | `/api/document` | Chunk and store documents |
| `DELETE` | `/api/document` | Delete documents by chunk ID |
| `POST` | `/api/query` | Search a collection directly |
| `POST` | `/api/rag` | Retrieve context and generate an answer |

Create a collection:

```bash
curl -X POST http://localhost:3000/api/collections \
  -H 'content-type: application/json' \
  -d '{"collectionName":"docs"}'
```

Ask a grounded question:

```bash
curl -X POST http://localhost:3000/api/rag \
  -H 'content-type: application/json' \
  -d '{"collection":"docs","query":"What does the documentation say?","dbResultsCount":5}'
```

The RAG response includes the answer and source objects with chunk ID, content, metadata, and distance so clients can cite or inspect the evidence.

## Quality checks

Run these before opening a change:

```bash
cd rag-server
bunx tsc --noEmit
bun test
bun run build

cd ../rag-preprocessing
bunx tsc --noEmit
```

## Notes for deployment

This repository is configured for local development. Before exposing it outside a trusted network, add authentication and authorization, restrict or remove the reset route, define request-size/rate limits at the reverse proxy, use persistent Chroma storage, and provide a production-ready OpenAI-compatible model endpoint.
