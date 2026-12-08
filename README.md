# Job Feed – Beep Engineering Task

A Python-based job feed built from 325 fictional job posts. This project implements the Backend track requirements and includes an additional responsive frontend for exploring fresher-friendly job listings.

**Live Frontend:** https://beep-job-feed-backend.vercel.app

**GitHub Repository:** https://github.com/seshasai7d7-source/beep-job-feed-backend

## Run the tests

```bash
python -m pip install pytest
python -m pytest -q
```

## Run the backend API

The API uses Python's standard library, so no web-framework dependency is required.

```bash
python server.py
```

Open `http://127.0.0.1:8000/jobs`.

### Search examples

- `http://127.0.0.1:8000/jobs?city=Pune`
- `http://127.0.0.1:8000/jobs?city=Pune&q=analyst`
- `http://127.0.0.1:8000/jobs?q=developer&fresher_only=false`

The default response contains fresher-friendly roles (minimum experience of 0 or 1 year),
normalizes city names, removes duplicates, and sorts by `posted_on` newest first.

## Search function

```python
from jobfeed.feed import load, search

jobs = load("data/jobs.json")
results = search(jobs, city="Pune", role_contains="analyst")
```

The original tests in `tests/` are intentionally unchanged.

## Run the frontend locally

The frontend is a static site and reads `data/jobs.json` directly. From the repository root, start a local static file server:

```bash
python -m http.server 8080
```

Open `http://127.0.0.1:8080/` in your browser. The frontend is served from the repository root; the data file remains available at `/data/jobs.json`.

## Deploy the frontend to Vercel

Import this repository into Vercel and use the repository root as the project root and static output directory. Set the framework preset to **Other** and leave the build command empty; `vercel.json` configures the output directory as `.`. Deploy the project root so both `index.html` and `data/jobs.json` are included.
