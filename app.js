"use strict";

const jobsList = document.querySelector("#job-list");
const statusMessage = document.querySelector("#status");
const resultCount = document.querySelector("#result-count");
const searchInput = document.querySelector("#job-search");
const cityFilter = document.querySelector("#city-filter");

const cityAliases = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "navi mumbai": "Mumbai",
};

const trackingParameters = new Set([
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "referrer",
  "source",
]);

let fresherJobs = [];

function normalizeText(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function normalizeCity(city) {
  const cleaned = String(city || "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return "";
  }

  return cityAliases[cleaned.toLocaleLowerCase()]
    || cleaned.toLocaleLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

function acceptsFresher(experience) {
  const text = String(experience || "").toLocaleLowerCase();
  if (text.includes("fresher") || text.includes("intern")) {
    return true;
  }

  const firstNumber = text.match(/\d+/);
  return firstNumber !== null && Number(firstNumber[0]) <= 1;
}

function canonicalUrl(value) {
  if (!value) {
    return "";
  }

  try {
    const url = new URL(String(value).trim());
    url.hash = "";

    for (const key of [...url.searchParams.keys()]) {
      const loweredKey = key.toLocaleLowerCase();
      if (loweredKey.startsWith("utm_") || trackingParameters.has(loweredKey)) {
        url.searchParams.delete(key);
      }
    }

    url.searchParams.sort();
    if (url.pathname.length > 1) {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }
    return url.toString();
  } catch (error) {
    return String(value).trim().split("#", 1)[0].split("?", 1)[0].replace(/\/+$/, "");
  }
}

function deduplicateJobs(jobs) {
  const seen = new Set();
  return jobs.filter((job) => {
    const key = [
      normalizeText(job.company),
      normalizeText(job.title),
      normalizeText(job.city),
      canonicalUrl(job.url),
    ].join("\u0000");
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function postedDateValue(job) {
  const date = Date.parse(job.posted_on || "");
  return Number.isNaN(date) ? 0 : date;
}

function formatPostedDate(value) {
  const date = new Date(`${value || ""}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value || "Date not available";
  }
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function addDetail(parent, text, className) {
  const detail = document.createElement("span");
  detail.className = className;
  detail.textContent = text;
  parent.append(detail);
}

function createJobCard(job) {
  const item = document.createElement("li");
  item.className = "job-card";

  const company = document.createElement("p");
  company.className = "job-company";
  company.textContent = job.company || "Company not listed";

  const title = document.createElement("h3");
  title.className = "job-title";
  title.textContent = job.title || "Untitled role";

  const details = document.createElement("div");
  details.className = "job-details";
  addDetail(details, job.city || "Location not listed", "job-detail");
  addDetail(details, job.experience || "Experience not listed", "job-detail job-detail-experience");

  const footer = document.createElement("div");
  footer.className = "job-card-footer";
  const posted = document.createElement("time");
  posted.className = "posted-date";
  posted.dateTime = job.posted_on || "";
  posted.textContent = `Posted ${formatPostedDate(job.posted_on)}`;
  footer.append(posted);

  if (job.url) {
    const link = document.createElement("a");
    link.className = "job-link";
    link.href = job.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "View job";
    link.setAttribute("aria-label", `View ${job.title || "job"} at ${job.company || "the original site"}`);
    footer.append(link);
  }

  item.append(company, title, details, footer);
  return item;
}

function showStatus(message, state) {
  statusMessage.replaceChildren();
  statusMessage.className = "status-message";
  statusMessage.setAttribute("role", state === "error" ? "alert" : "status");
  statusMessage.hidden = false;

  if (state === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "loading-spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusMessage.append(spinner);
  }

  const text = document.createElement("span");
  text.textContent = message;
  statusMessage.append(text);

  if (state === "error") {
    statusMessage.classList.add("status-error");
    const retry = document.createElement("button");
    retry.className = "retry-button";
    retry.type = "button";
    retry.textContent = "Try again";
    retry.addEventListener("click", loadJobs, { once: true });
    statusMessage.append(retry);
  }
}

function updateCityOptions() {
  const cities = [...new Set(fresherJobs.map((job) => job.city).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second));
  cityFilter.replaceChildren(new Option("All locations", ""));
  for (const city of cities) {
    cityFilter.add(new Option(city, city));
  }
}

function renderJobs() {
  const query = normalizeText(searchInput.value);
  const selectedCity = normalizeText(cityFilter.value);
  const filteredJobs = fresherJobs.filter((job) => {
    const matchesSearch = !query
      || normalizeText(job.title).includes(query)
      || normalizeText(job.company).includes(query);
    return matchesSearch && (!selectedCity || normalizeText(job.city) === selectedCity);
  });

  jobsList.replaceChildren(...filteredJobs.map(createJobCard));
  resultCount.textContent = `${filteredJobs.length} of ${fresherJobs.length} fresher-friendly jobs`;
  jobsList.setAttribute("aria-busy", "false");

  if (filteredJobs.length === 0) {
    showStatus(
      fresherJobs.length === 0
        ? "No fresher-friendly jobs are available right now."
        : "No jobs match your search. Try another title, company, or location.",
      "empty",
    );
    return;
  }

  statusMessage.hidden = true;
}

async function loadJobs() {
  jobsList.replaceChildren();
  jobsList.setAttribute("aria-busy", "true");
  resultCount.textContent = "";
  showStatus("Loading jobs…", "loading");

  try {
    const response = await fetch("./data/jobs.json");
    if (!response.ok) {
      throw new Error(`Could not load jobs (HTTP ${response.status}).`);
    }

    const jobs = await response.json();
    if (!Array.isArray(jobs)) {
      throw new Error("The jobs data has an unexpected format.");
    }

    fresherJobs = deduplicateJobs(
      jobs
        .filter((job) => job && acceptsFresher(job.experience))
        .map((job) => ({ ...job, city: normalizeCity(job.city) })),
    ).sort((first, second) => postedDateValue(second) - postedDateValue(first));

    updateCityOptions();
    renderJobs();
  } catch (error) {
    jobsList.setAttribute("aria-busy", "false");
    resultCount.textContent = "";
    showStatus(
      error instanceof Error ? error.message : "Something went wrong while loading jobs.",
      "error",
    );
  }
}

searchInput.addEventListener("input", renderJobs);
cityFilter.addEventListener("change", renderJobs);
loadJobs();
