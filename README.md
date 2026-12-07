# Job Feed – Beep Engineering Task

A small Python job feed built from 325 fictional job posts.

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
