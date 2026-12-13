"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { analyzeRequest, facets } = require("../analysis.js");

const corpus = JSON.parse(readFileSync(join(__dirname, "corpus.json"), "utf8"));

test("labeled corpus measures false positives and missed confirmed facets", () => {
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  const totalExpected = corpus.reduce((count, sample) => count + sample.expectedConfirmed.length, 0);

  for (const sample of corpus) {
    const findings = analyzeRequest(sample.request);
    const expected = new Set(sample.expectedConfirmed);
    const confirmed = new Set(findings
      .filter((finding) => finding.status === "confirmed")
      .map((finding) => finding.facetKey));

    for (const key of confirmed) {
      if (expected.has(key)) truePositives++;
      else falsePositives++;
    }
    for (const key of expected) {
      if (!confirmed.has(key)) falseNegatives++;
    }
  }

  const precision = truePositives / (truePositives + falsePositives);
  const recall = truePositives / (truePositives + falseNegatives);
  console.log(`Corpus: ${truePositives} true positives, ${falsePositives} false positives, ${falseNegatives} missed confirmations; precision ${(precision * 100).toFixed(1)}%, recall ${(recall * 100).toFixed(1)}%`);

  assert.equal(falsePositives, 0, "corpus should not confirm any unlabeled category");
  assert.equal(falseNegatives, 0, "corpus should find every labeled category");
  assert.equal(totalExpected, truePositives);
});

test("selected categories constrain findings and preserve exact source evidence", () => {
  const request = "Customers can search the catalogue.";
  const findings = analyzeRequest(request, ["functionality"]);
  const confirmed = findings.find((finding) => finding.status === "confirmed");

  assert.equal(findings.length, 1);
  assert.equal(confirmed.facetKey, "functionality");
  assert.equal(request.slice(confirmed.start, confirmed.start + confirmed.length), confirmed.evidence);
  assert.equal(confirmed.rule, facets.find((facet) => facet.key === "functionality").rule);
});

test("empty request yields only missing categories selected for review", () => {
  const findings = analyzeRequest("", ["audience", "budget"]);
  assert.deepEqual(findings.map((finding) => finding.facetKey), ["audience", "budget"]);
  assert.ok(findings.every((finding) => finding.status === "missing"));
});

test("timeline evidence includes the date instead of only its preposition", () => {
  const request = "Ship the product by 15 July.";
  const timeline = analyzeRequest(request, ["timeline"]).find((finding) => finding.status === "confirmed");
  assert.equal(timeline.evidence, "by 15 July");
  assert.equal(request.slice(timeline.start, timeline.start + timeline.length), "by 15 July");
});

test("timeline evidence points to a specific duration, not a generic launch word", () => {
  const request = "Launch within 5 weeks.";
  const timeline = analyzeRequest(request, ["timeline"]).find((finding) => finding.status === "confirmed");
  assert.equal(timeline.evidence, "within 5 weeks");
});

test("relative deadline wording is unclear rather than a confirmed date", () => {
  const findings = analyzeRequest("Build a portal and have it ready by the end of next month.", ["deliverables", "timeline"]);
  const timeline = findings.find((finding) => finding.facetKey === "timeline");
  assert.equal(timeline.status, "unclear");
  assert.equal(timeline.evidence, "by the end of next month");
});
