"""Utilities for loading, cleaning, and searching the fresher job feed."""

import json
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}

_TRACKING_PARAMS = {
    "fbclid",
    "gclid",
    "mc_cid",
    "mc_eid",
    "ref",
    "referrer",
    "source",
}


def load(path="data/jobs.json"):
    """Load job records from a JSON file."""
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def normalize_city(city):
    """Normalize city names and apply aliases without regard to case."""
    if city is None:
        return ""
    cleaned = " ".join(str(city).strip().split())
    if not cleaned:
        return ""
    alias = CITY_ALIASES.get(cleaned.casefold())
    return alias if alias else cleaned.title()


def min_years(experience):
    """Return the minimum experience accepted; fresher/intern roles are 0."""
    if experience is None:
        return None
    text = str(experience).casefold()
    if "fresher" in text or "intern" in text:
        return 0
    numbers = re.findall(r"\d+", text)
    return int(numbers[0]) if numbers else None


def is_fresher(job):
    """A post is for freshers if it accepts zero or one year of experience."""
    years = min_years(job.get("experience"))
    return years is not None and years <= 1


def _canonical_url(url):
    """Remove common tracking parameters while retaining meaningful query data."""
    if not url:
        return ""
    parts = urlsplit(str(url).strip())
    query = [
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not key.casefold().startswith("utm_")
        and key.casefold() not in _TRACKING_PARAMS
    ]
    query.sort(key=lambda item: (item[0].casefold(), item[1]))
    return urlunsplit(
        (parts.scheme.casefold(), parts.netloc.casefold(), parts.path.rstrip("/"), urlencode(query), "")
    )


def dedupe(jobs):
    """Remove duplicate posts using case-insensitive fields and clean URLs."""
    seen = set()
    unique = []
    for job in jobs:
        company = " ".join(str(job.get("company", "")).split()).casefold()
        title = " ".join(str(job.get("title", "")).split()).casefold()
        city = normalize_city(job.get("city")).casefold()
        url = _canonical_url(job.get("url"))
        key = (company, title, city, url)
        if key not in seen:
            seen.add(key)
            unique.append(job)
    return unique


def fresher_feed(jobs):
    """Return unique fresher jobs with normalized city names."""
    return [
        dict(job, city=normalize_city(job.get("city")))
        for job in dedupe(jobs)
        if is_fresher(job)
    ]


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Search jobs by city and title substring, newest posts first.

    By default, only roles accepting zero or one year of experience are returned.
    """
    results = fresher_feed(jobs) if fresher_only else [
        dict(job, city=normalize_city(job.get("city"))) for job in dedupe(jobs)
    ]

    if city:
        wanted_city = normalize_city(city).casefold()
        results = [job for job in results if job["city"].casefold() == wanted_city]

    if role_contains:
        needle = str(role_contains).strip().casefold()
        results = [
            job for job in results
            if needle in str(job.get("title", "")).casefold()
        ]

    return sorted(
        results,
        key=lambda job: str(job.get("posted_on") or ""),
        reverse=True,
    )
