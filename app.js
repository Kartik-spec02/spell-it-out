"use strict";

const { analyzeRequest, facets, vagueTerms } = window.SpellItOutAnalyzer;
const requestInput = document.querySelector("#request-input");
const analyseButton = document.querySelector("#analyse-button");
const results = document.querySelector("#results");
const sourceText = document.querySelector("#source-text");
const findingsList = document.querySelector("#findings-list");
const findingCount = document.querySelector("#finding-count");
const briefEditor = document.querySelector("#brief-editor");
const checklistEditor = document.querySelector("#checklist-editor");
const questionsEditor = document.querySelector("#questions-editor");
const liveStatus = document.querySelector("#live-status");
const inputStatus = document.querySelector("#input-status");
const categoryOptions = document.querySelector("#category-options");
const categoryStatus = document.querySelector("#category-status");
const templateSelect = document.querySelector("#template-select");
const templateDescription = document.querySelector("#template-description");
const MAX_WORDS = 2000;

const templates = {
  general: {
    label: "General project",
    description: "All categories are included. Choose only the questions relevant to this request.",
    categories: facets.map((facet) => facet.key)
  },
  website: {
    label: "Website",
    description: "Website-focused categories, including content, platform, launch, and acceptance.",
    categories: ["deliverables", "functionality", "audience", "timeline", "responsibilities", "constraints", "acceptance", "budget"],
    questions: {
      deliverables: "Which pages and deliverables are in scope?",
      functionality: "What should visitors be able to do on the website?",
      constraints: "Are there required content platforms, browsers, or device targets?"
    }
  },
  mobile: {
    label: "Mobile app",
    description: "App-focused categories, including users, device/platform needs, and release criteria.",
    categories: ["deliverables", "functionality", "audience", "timeline", "responsibilities", "constraints", "acceptance", "budget"],
    questions: {
      deliverables: "Which mobile platforms and app deliverables are in scope?",
      functionality: "Which actions should users be able to complete in the app?",
      constraints: "Which operating systems, devices, or app-store requirements apply?"
    }
  },
  ecommerce: {
    label: "Online store",
    description: "Store-focused categories, including customer actions, payments, platform, and launch.",
    categories: ["deliverables", "functionality", "audience", "timeline", "responsibilities", "constraints", "acceptance", "budget"],
    questions: {
      functionality: "Which catalogue, checkout, payment, and order actions are required?",
      constraints: "Are there required commerce platforms, payment providers, or fulfillment integrations?"
    }
  },
  design: {
    label: "Brand or design",
    description: "Design-focused categories, including audience, supplied assets, deliverables, and sign-off.",
    categories: ["deliverables", "audience", "timeline", "responsibilities", "constraints", "acceptance", "budget"],
    questions: {
      deliverables: "Which brand assets and file formats are required?",
      audience: "Who needs to recognize and use this brand?",
      constraints: "Are there required print, web, or accessibility specifications?"
    }
  }
};

let currentFindings = [];
let currentCategoryKeys = [];
let currentTemplateKey = "general";

function countWords(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function renderCategoryOptions(selectedKeys) {
  categoryOptions.replaceChildren();
  for (const facet of facets) {
    const label = document.createElement("label");
    label.className = "category-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = facet.key;
    checkbox.checked = selectedKeys.includes(facet.key);
    checkbox.addEventListener("change", () => {
      templateSelect.value = "custom";
      templateDescription.textContent = "Your selected categories. No client facts are added by a template.";
      categoryStatus.textContent = "";
    });
    const text = document.createElement("span");
    text.textContent = facet.label;
    label.append(checkbox, text);
    categoryOptions.appendChild(label);
  }
}

function selectTemplate(templateKey) {
  const template = templates[templateKey];
  if (!template) return;
  renderCategoryOptions(template.categories);
  templateDescription.textContent = template.description;
  categoryStatus.textContent = "";
}

function selectedCategoryKeys() {
  return [...categoryOptions.querySelectorAll("input:checked")].map((checkbox) => checkbox.value);
}

function createFinding(finding, index) {
  const article = document.createElement("article");
  article.className = `finding-card ${finding.status}`;
  article.dataset.findingIndex = String(index);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "finding";
  button.dataset.findingIndex = String(index);
  const navigationLabel = finding.start >= 0
    ? "Locate evidence in the original request."
    : "No matching source phrase was found.";
  button.setAttribute("aria-label", `${finding.title}${finding.evidence ? `. Evidence: ${finding.evidence}` : ""}. ${navigationLabel}`);

  const top = document.createElement("span");
  top.className = "finding-top";
  const badge = document.createElement("span");
  badge.className = `badge ${finding.status}`;
  badge.textContent = finding.status[0].toUpperCase() + finding.status.slice(1);
  top.appendChild(badge);
  if (finding.status !== "missing") {
    const locate = document.createElement("span");
    locate.className = "finding-source";
    locate.textContent = "Locate evidence";
    top.appendChild(locate);
  }

  const title = document.createElement("span");
  title.className = "finding-title";
  title.textContent = finding.title;
  button.append(top, title);

  if (finding.quote) {
    const quote = document.createElement("span");
    quote.className = "finding-quote";
    quote.textContent = `“${finding.quote}”`;
    button.appendChild(quote);
  }

  const details = document.createElement("details");
  details.className = "rule-details";
  const summary = document.createElement("summary");
  summary.textContent = "How this was found";
  const explanation = document.createElement("p");
  explanation.textContent = `Rule: ${finding.rule}`;
  details.append(summary, explanation);
  if (finding.evidence) {
    const evidence = document.createElement("p");
    evidence.textContent = `Matched words: “${finding.evidence}”`;
    details.appendChild(evidence);
  }

  const resolution = document.createElement("button");
  resolution.type = "button";
  resolution.className = "resolution-button";
  resolution.dataset.resolveIndex = String(index);
  resolution.textContent = "Mark resolved";
  resolution.setAttribute("aria-label", `Mark as resolved: ${finding.title}`);
  const resolutionState = document.createElement("span");
  resolutionState.className = "resolution-state";
  resolutionState.textContent = "Review status: Open";
  article.append(button, details, resolutionState, resolution);
  return article;
}

function renderEvidence() {
  const ranges = currentFindings
    .filter((finding) => finding.start >= 0 && finding.length > 0)
    .map((finding) => ({
      start: finding.start,
      end: finding.start + finding.length,
      titles: [finding.title]
    }))
    .sort((a, b) => a.start - b.start);
  const mergedRanges = [];
  for (const range of ranges) {
    const previous = mergedRanges[mergedRanges.length - 1];
    if (previous && range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
      previous.titles.push(...range.titles);
    } else {
      mergedRanges.push({ ...range });
    }
  }

  sourceText.replaceChildren();
  let cursor = 0;
  for (const range of mergedRanges) {
    sourceText.appendChild(document.createTextNode(sourceText.dataset.request.slice(cursor, range.start)));
    const mark = document.createElement("mark");
    mark.className = "evidence-highlight";
    mark.textContent = sourceText.dataset.request.slice(range.start, range.end);
    mark.dataset.start = String(range.start);
    mark.dataset.end = String(range.end);
    mark.tabIndex = 0;
    mark.setAttribute("aria-label", `Evidence: ${[...new Set(range.titles)].join("; ")}`);
    sourceText.appendChild(mark);
    cursor = range.end;
  }
  sourceText.appendChild(document.createTextNode(sourceText.dataset.request.slice(cursor)));
}

function renderFindings() {
  findingsList.replaceChildren();
  currentFindings.forEach((finding, index) => findingsList.appendChild(createFinding(finding, index)));
  findingCount.textContent = String(currentFindings.length);
  if (currentFindings.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-findings";
    empty.textContent = "No findings for the selected categories.";
    findingsList.appendChild(empty);
  }
  renderEvidence();
}

function buildDraft(findings, templateKey) {
  const confirmed = findings.filter((finding) => finding.status === "confirmed");
  const missing = findings.filter((finding) => finding.status === "missing");
  const unclear = findings.filter((finding) => finding.status === "unclear");
  const briefLines = [
    "PROJECT BRIEF — DRAFT",
    "",
    "Confirmed from the request:",
    ...(confirmed.length ? confirmed.map((finding) => `- ${finding.title.replace(/: mentioned in the request$/, "")}: ${finding.quote}`) : ["- To be confirmed"]),
    "",
    "Open points:",
    ...(missing.length || unclear.length
      ? [...unclear.map((finding) => `- Clarify: ${finding.title}`), ...missing.map((finding) => `- To be confirmed: ${finding.title}`)]
      : ["- None identified by this rule-based check. Review with the client."])
  ];
  const checklistLines = [
    "PROJECT CHECKLIST",
    "",
    ...confirmed.map((finding) => `☐ Confirm: ${finding.title.replace(/: mentioned in the request$/, "")} — ${finding.quote}`),
    ...unclear.map((finding) => `☐ Clarify: ${finding.title}`),
    ...missing.map((finding) => `☐ Ask: ${finding.title}`),
    ...(findings.length === 0 ? ["☐ Review the request and confirm the scope with the client"] : [])
  ];
  const questions = [...unclear, ...missing]
    .sort((a, b) => a.priority - b.priority)
    .map((finding) => {
      const facet = facets.find((item) => item.key === finding.facetKey);
      if (facet) return templates[templateKey]?.questions?.[facet.key] || facet.question;
      const vague = vagueTerms.find((item) => item.label === finding.title);
      return vague ? vague.question : `Could you clarify: ${finding.title}?`;
    });

  briefEditor.value = briefLines.join("\n");
  checklistEditor.value = checklistLines.join("\n");
  questionsEditor.value = questions.length ? questions.map((question, index) => `${index + 1}. ${question}`).join("\n") : "No open questions identified. Confirm the draft with your client.";
}

function analyse() {
  const text = requestInput.value.trim();
  const words = countWords(text);
  if (!text) {
    inputStatus.textContent = "Paste a project request before analysing.";
    requestInput.focus();
    return;
  }
  if (words > MAX_WORDS) {
    inputStatus.textContent = `Please keep the request to ${MAX_WORDS.toLocaleString()} words or fewer.`;
    requestInput.focus();
    return;
  }
  const categories = selectedCategoryKeys();
  if (categories.length === 0) {
    categoryStatus.textContent = "Choose at least one category to review.";
    categoryOptions.querySelector("input")?.focus();
    return;
  }

  inputStatus.textContent = "";
  categoryStatus.textContent = "";
  currentCategoryKeys = categories;
  currentTemplateKey = templateSelect.value;
  currentFindings = analyzeRequest(text, currentCategoryKeys).map((finding) => ({ ...finding, resolution: "open" }));
  sourceText.dataset.request = text;
  renderFindings();
  buildDraft(currentFindings, currentTemplateKey);
  results.hidden = false;
  liveStatus.textContent = "Analysis complete. Review the evidence, mark decisions, and edit the draft before sharing.";
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setActiveTab(tab, moveFocus) {
  document.querySelectorAll(".tab").forEach((item) => {
    const active = item === tab;
    item.classList.toggle("active", active);
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.hidden = panel.id !== `panel-${tab.dataset.panel}`;
  });
  if (moveFocus) tab.focus();
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    liveStatus.textContent = `${label} copied to clipboard.`;
  } catch (error) {
    liveStatus.textContent = "Clipboard access was unavailable. Select and copy the text manually.";
  }
}

function exportMarkdown() {
  const selected = new Set(currentCategoryKeys);
  const categoryLabels = facets.filter((facet) => selected.has(facet.key)).map((facet) => facet.label);
  const findingLines = currentFindings.map((finding) => [
    `- **${finding.status} / ${finding.resolution}** — ${finding.title}`,
    finding.evidence ? `  - Evidence: “${finding.evidence}”` : "",
    `  - Rule: ${finding.rule}`
  ].filter(Boolean).join("\n"));
  const markdown = [
    "# Spell It Out — project review",
    "",
    `Template: ${templates[currentTemplateKey]?.label || "Custom categories"}`,
    `Reviewed categories: ${categoryLabels.join(", ")}`,
    "",
    "## Original request",
    "",
    sourceText.dataset.request || "",
    "",
    "## Findings and review decisions",
    "",
    ...findingLines,
    "",
    "## Draft brief",
    "",
    briefEditor.value,
    "",
    "## Checklist",
    "",
    checklistEditor.value,
    "",
    "## Questions for the client",
    "",
    questionsEditor.value,
    ""
  ].join("\n");
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "spell-it-out-project-review.md";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  liveStatus.textContent = "Markdown review exported.";
}

function updateResolution(index) {
  const finding = currentFindings[index];
  if (!finding) return;
  finding.resolution = finding.resolution === "resolved" ? "open" : "resolved";
  const article = findingsList.querySelector(`[data-finding-index="${index}"]`);
  const button = article.querySelector(".resolution-button");
  const state = article.querySelector(".resolution-state");
  article.classList.toggle("is-resolved", finding.resolution === "resolved");
  state.textContent = `Review status: ${finding.resolution === "resolved" ? "Resolved" : "Open"}`;
  button.textContent = finding.resolution === "resolved" ? "Reopen" : "Mark resolved";
  button.setAttribute("aria-label", `${finding.resolution === "resolved" ? "Reopen" : "Mark as resolved"}: ${finding.title}`);
  liveStatus.textContent = `${finding.title} marked ${finding.resolution}.`;
}

function locateEvidence(index) {
  const finding = currentFindings[index];
  if (!finding) return;
  if (finding.start < 0) {
    liveStatus.textContent = `${finding.title} has no matching source text because it is a missing category.`;
    return;
  }
  const mark = [...sourceText.querySelectorAll("mark")].find((item) => (
    Number(item.dataset.start) <= finding.start && Number(item.dataset.end) > finding.start
  ));
  sourceText.focus();
  if (mark) {
    mark.focus();
    mark.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  liveStatus.textContent = `Evidence for ${finding.title} is highlighted in the original request.`;
}

function createPrintMirrors() {
  document.querySelectorAll(".editor").forEach((editor) => {
    if (editor.nextElementSibling?.classList.contains("print-editor")) return;
    const mirror = document.createElement("div");
    mirror.className = "print-editor";
    mirror.textContent = editor.value;
    editor.insertAdjacentElement("afterend", mirror);
  });
}

function removePrintMirrors() {
  document.querySelectorAll(".print-editor").forEach((mirror) => mirror.remove());
}

function startOver() {
  if (!window.confirm("Start over? This clears the request, findings, and your edits.")) return;

  requestInput.value = "";
  requestInput.dispatchEvent(new Event("input"));
  selectTemplate("general");
  templateSelect.value = "general";
  currentFindings = [];
  currentCategoryKeys = [];
  currentTemplateKey = "general";
  sourceText.dataset.request = "";
  sourceText.replaceChildren();
  findingsList.replaceChildren();
  findingCount.textContent = "0";
  briefEditor.value = "";
  checklistEditor.value = "";
  questionsEditor.value = "";
  inputStatus.textContent = "";
  categoryStatus.textContent = "";
  results.hidden = true;
  liveStatus.textContent = "Review cleared. Start a new request when ready.";
  requestInput.focus();
}

requestInput.addEventListener("input", () => {
  const words = countWords(requestInput.value);
  document.querySelector("#word-count").textContent = `${words.toLocaleString()} / ${MAX_WORDS.toLocaleString()} words`;
  analyseButton.disabled = words > MAX_WORDS;
  inputStatus.textContent = words > MAX_WORDS ? `The request is over the ${MAX_WORDS.toLocaleString()} word limit.` : "";
});

templateSelect.addEventListener("change", () => {
  if (templateSelect.value === "custom") {
    templateDescription.textContent = "Choose the categories that fit this request. No client facts are added.";
    categoryStatus.textContent = "";
    return;
  }
  selectTemplate(templateSelect.value);
});
selectTemplate(templateSelect.value);
analyseButton.addEventListener("click", analyse);
document.querySelector("#example-button").addEventListener("click", () => {
  requestInput.value = "Build a modern website for our bakery quickly. Customers can place orders online, and I'll provide the photos.";
  requestInput.dispatchEvent(new Event("input"));
  requestInput.focus();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => setActiveTab(tab, false));
  tab.addEventListener("keydown", (event) => {
    const tabs = [...document.querySelectorAll(".tab")];
    const index = tabs.indexOf(tab);
    let target;
    if (event.key === "ArrowRight") target = tabs[(index + 1) % tabs.length];
    if (event.key === "ArrowLeft") target = tabs[(index - 1 + tabs.length) % tabs.length];
    if (event.key === "Home") target = tabs[0];
    if (event.key === "End") target = tabs[tabs.length - 1];
    if (target) {
      event.preventDefault();
      setActiveTab(target, true);
    }
  });
});

findingsList.addEventListener("click", (event) => {
  const resolution = event.target.closest("[data-resolve-index]");
  if (resolution) {
    updateResolution(Number(resolution.dataset.resolveIndex));
    return;
  }
  const findingButton = event.target.closest(".finding");
  if (findingButton) locateEvidence(Number(findingButton.dataset.findingIndex));
});

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", () => {
    const text = button.dataset.copy === "brief"
      ? `${briefEditor.value}\n\n${checklistEditor.value}`
      : questionsEditor.value;
    copyText(text, button.textContent.trim());
  });
});

document.querySelector("#export-button").addEventListener("click", exportMarkdown);
document.querySelector("#print-button").addEventListener("click", () => window.print());
document.querySelector("#start-over-button").addEventListener("click", startOver);
window.addEventListener("beforeprint", createPrintMirrors);
window.addEventListener("afterprint", removePrintMirrors);

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") analyse();
});
