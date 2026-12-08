"use strict";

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
const MAX_WORDS = 2000;

const vagueTerms = [
  { pattern: /\bmodern\b/gi, label: "Style is not defined", question: "What visual style or examples should guide the design?" },
  { pattern: /\bsimple\b/gi, label: "“Simple” needs a shared definition", question: "What should the experience make especially easy for users?" },
  { pattern: /\bclean\b/gi, label: "“Clean” is open to interpretation", question: "Could you share a reference for the look and feel you want?" },
  { pattern: /\buser[- ]friendly\b/gi, label: "Usability expectations are not specific", question: "Who will use this, and what should they be able to do easily?" },
  { pattern: /\b(?:quickly|soon|asap|urgent|as soon as possible)\b/gi, label: "Deadline is not specific", question: "What date should this be delivered or ready for review?" },
  { pattern: /\b(?:high[- ]quality|professional|intuitive|seamless|robust|scalable)\b/gi, label: "This quality term needs a concrete example", question: "What would this look like when it meets your expectations?" }
];

const facets = [
  {
    key: "deliverables",
    label: "Deliverables",
    description: "What exactly should be delivered?",
    question: "What specific deliverables and parts are in scope?",
    priority: 1,
    pattern: /\b(?:website|web site|landing page|web app|application|mobile app|app|software|logo|brand(?:ing)?|design|mock[- ]?up|prototype|report|dashboard|presentation|video|store|e-?commerce|api|integration|plugin|document|campaign|course|podcast|newsletter|wireframe|page|pages)\b/i
  },
  {
    key: "functionality",
    label: "Features and functionality",
    description: "What should the deliverable do?",
    question: "What are the must-have features or actions the deliverable should support?",
    priority: 2,
    pattern: /\b(?:include|includes|including|feature|features|must have|needs? to|should be able to|allow(?:s|ed)?|support(?:s|ed)?|functionality|online ordering|booking|checkout|payment|search|filter|login|sign[- ]?in|upload|download|contact form|contact us)\b/i
  },
  {
    key: "audience",
    label: "Audience",
    description: "Who is this for?",
    question: "Who is the intended audience or primary user?",
    priority: 3,
    pattern: /\b(?:target audience|intended audience|primary users?|customers?|clients?|end users?|visitors?|students?|employees?)\b/i
  },
  {
    key: "timeline",
    label: "Timeline",
    description: "When is it due?",
    question: "What is the target delivery date, and are there any review milestones?",
    priority: 4,
    pattern: /\b(?:by|before|on|due|deadline|launch|deliver(?:y|ed)?|ready|week|month|day|january|february|march|april|may|june|july|august|september|october|november|december|20\d{2})\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/i,
    vaguePattern: /\b(?:quickly|soon|asap|urgent|as soon as possible)\b/i
  },
  {
    key: "responsibilities",
    label: "Responsibilities and assets",
    description: "Who provides content, images, and other materials?",
    question: "Who will provide the copy, images, and any other materials needed?",
    priority: 5,
    pattern: /\b(?:i|we|you|client|team|they)(?:['’]ll)?\s+(?:(?:will|can|must|should|need to|are responsible for)\s+)?(?:provide|supply|handle|write|create|deliver)\b|\b(?:provided|supplied|written|created)\s+by\b|\bresponsible for\b/i
  },
  {
    key: "constraints",
    label: "Constraints",
    description: "Are there technical or platform requirements?",
    question: "Are there required platforms, devices, technologies, or other constraints?",
    priority: 6,
    pattern: /\b(?:must use|built with|using|platform|browser|mobile|desktop|ios|android|wordpress|shopify|react|next\.?js|technology|technical|constraint|compatible|accessibility)\b/i
  },
  {
    key: "acceptance",
    label: "Definition of done",
    description: "How will you decide the work is complete?",
    question: "What does a successful result look like, and who will approve it?",
    priority: 7,
    pattern: /\b(?:done|complete|completed|success(?:ful)?|accept(?:ance|ed)?|approve|approved|sign[- ]?off|deliverable criteria|ready for launch)\b/i
  },
  {
    key: "budget",
    label: "Budget",
    description: "What budget has been agreed?",
    question: "What budget range has been set for this project?",
    priority: 8,
    pattern: /\b(?:budget|cost|price|pricing|fee|payment|paid|quote|quotation)\b|\$\s?\d|£\s?\d|€\s?\d|₹\s?\d/i
  }
];

function countWords(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function getSentences(text) {
  const matches = [];
  const expression = /[^.!?\n]+(?:[.!?]+|$)|[^\n]+/g;
  let match;
  while ((match = expression.exec(text)) !== null) {
    const raw = match[0];
    const leadingWhitespace = raw.length - raw.trimStart().length;
    const value = raw.trim();
    if (value) matches.push({ text: value, start: match.index + leadingWhitespace });
  }
  return matches;
}

function firstMatchingSentence(sentences, pattern) {
  return sentences.find((sentence) => pattern.test(sentence.text));
}

function analyzeRequest(text) {
  const sentences = getSentences(text);
  const findings = [];
  const presentFacets = new Set();
  const vagueFacets = new Set();
  const seenVagueTerms = new Set();

  for (const facet of facets) {
    const sentence = firstMatchingSentence(sentences, facet.pattern);
    if (sentence) {
      presentFacets.add(facet.key);
      findings.push({
        status: "confirmed",
        title: `${facet.label}: mentioned in the request`,
        quote: sentence.text,
        start: sentence.start,
        length: sentence.text.length,
        priority: facet.priority
      });
    }

    if (facet.vaguePattern) {
      const vagueSentence = firstMatchingSentence(sentences, facet.vaguePattern);
      if (vagueSentence) {
        vagueFacets.add(facet.key);
        const termMatch = facet.vaguePattern.exec(vagueSentence.text);
        const quote = termMatch ? termMatch[0] : vagueSentence.text;
        findings.push({
          status: "unclear",
          title: facet.description,
          quote,
          start: vagueSentence.start + (termMatch ? termMatch.index : 0),
          length: quote.length,
          priority: facet.priority
        });
        seenVagueTerms.add(quote.toLowerCase());
      }
    }
  }

  for (const vague of vagueTerms) {
    const regex = new RegExp(vague.pattern.source, vague.pattern.flags);
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (!seenVagueTerms.has(match[0].toLowerCase())) {
        findings.push({
          status: "unclear",
          title: vague.label,
          quote: match[0],
          start: match.index,
          length: match[0].length,
          priority: 2
        });
        seenVagueTerms.add(match[0].toLowerCase());
      }
      if (match[0].length === 0) regex.lastIndex++;
    }
  }

  for (const facet of facets) {
    if (!presentFacets.has(facet.key) && !vagueFacets.has(facet.key)) {
      findings.push({
        status: "missing",
        title: facet.description,
        quote: "",
        start: -1,
        length: 0,
        priority: facet.priority
      });
    }
  }

  return findings.sort((a, b) => a.priority - b.priority || statusOrder(a.status) - statusOrder(b.status));
}

function statusOrder(status) {
  return { unclear: 0, confirmed: 1, missing: 2 }[status];
}

function createFinding(finding, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `finding ${finding.status}`;
  button.dataset.findingIndex = String(index);

  const top = document.createElement("span");
  top.className = "finding-top";
  const badge = document.createElement("span");
  badge.className = `badge ${finding.status}`;
  badge.textContent = finding.status[0].toUpperCase() + finding.status.slice(1);
  top.appendChild(badge);
  if (finding.status !== "missing") {
    const locate = document.createElement("span");
    locate.className = "finding-source";
    locate.textContent = "Locate ↗";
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
  return button;
}

function renderFindings(findings) {
  findingsList.replaceChildren();
  findings.forEach((finding, index) => findingsList.appendChild(createFinding(finding, index)));
  findingCount.textContent = String(findings.length);
  if (findings.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-findings";
    empty.textContent = "No findings yet. Add a request above and analyse it.";
    findingsList.appendChild(empty);
  }
}

function buildDraft(findings) {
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
    ...(confirmed.length + unclear.length + missing.length === 0 ? ["☐ Review the request and confirm the scope with the client"] : [])
  ];
  const questions = [...unclear, ...missing]
    .sort((a, b) => a.priority - b.priority)
    .map((finding) => {
      const facet = facets.find((item) => item.description === finding.title || `${item.label}: mentioned in the request` === finding.title);
      if (finding.status === "unclear" && finding.title === "Deadline is not specific") {
        return "What date should this be delivered or ready for review?";
      }
      if (finding.status === "unclear" && finding.title.includes("Style")) {
        return "What visual style or examples should guide the design?";
      }
      const vague = vagueTerms.find((item) => item.label === finding.title);
      return facet ? facet.question : vague ? vague.question : `Could you clarify: ${finding.title}?`;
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

  inputStatus.textContent = "";
  const findings = analyzeRequest(text);
  window.currentFindings = findings;
  sourceText.value = text;
  renderFindings(findings);
  buildDraft(findings);
  results.hidden = false;
  liveStatus.textContent = "Analysis complete. Review the evidence and edit the draft before sharing.";
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setActiveTab(tab) {
  document.querySelectorAll(".tab").forEach((item) => {
    const active = item === tab;
    item.classList.toggle("active", active);
    item.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.hidden = panel.id !== `panel-${tab.dataset.panel}`;
  });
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
  const markdown = [
    "# Spell It Out — project review",
    "",
    "## Original request",
    "",
    sourceText.value,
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

requestInput.addEventListener("input", () => {
  const words = countWords(requestInput.value);
  document.querySelector("#word-count").textContent = `${words.toLocaleString()} / ${MAX_WORDS.toLocaleString()} words`;
  analyseButton.disabled = words > MAX_WORDS;
  inputStatus.textContent = words > MAX_WORDS ? `The request is over the ${MAX_WORDS.toLocaleString()} word limit.` : "";
});

analyseButton.addEventListener("click", analyse);
document.querySelector("#example-button").addEventListener("click", () => {
  requestInput.value = "Build a modern website for our bakery quickly. We need online ordering and I'll provide the photos.";
  requestInput.dispatchEvent(new Event("input"));
  requestInput.focus();
});

document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => setActiveTab(tab)));
findingsList.addEventListener("click", (event) => {
  const button = event.target.closest(".finding");
  if (!button) return;
  const finding = window.currentFindings && window.currentFindings[Number(button.dataset.findingIndex)];
  if (!finding || finding.start < 0) return;
  sourceText.focus();
  sourceText.setSelectionRange(finding.start, finding.start + finding.length);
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

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") analyse();
});
