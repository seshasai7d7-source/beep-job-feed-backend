# Beep | Python job search API

A searchable feed built from **325 fictional job posts** for the Beep backend engineering task. The HTTP server runs on Python’s standard library.

[Live frontend](https://beep-job-feed-backend.vercel.app) · [Run the API](#run-the-backend-api) · [Portfolio](https://kollaseshasai.vercel.app/) · [GitHub profile](https://github.com/seshasai7d7-source)

## From query to results

Try `GET /jobs?city=Pune&q=analyst` for entry-level analyst roles in Pune. Add `&fresher_only=false` to include roles requiring more experience.

- [HTTP server](server.py) parses the query and returns JSON.
- [Search logic](jobfeed/feed.py) normalizes city names, removes duplicates, and sorts the newest matches first.
- The static frontend reads [sample data](data/jobs.json) directly, so the demo can run without a hosted Python process.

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
