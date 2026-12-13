"use strict";

(function (root, factory) {
  const analyzer = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = analyzer;
  if (root) root.SpellItOutAnalyzer = analyzer;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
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
      rule: "Looks for named outputs such as websites, apps, designs, documents, and integrations.",
      pattern: /\b(?:website|web site|webpage|web page|landing page|web app|application|mobile app|app|software|platform|portal|tool|logo|brand(?:ing)?|design|mock[- ]?up|prototype|report|dashboard|presentation|video|store|e-?commerce|api|integration|plugin|document|campaign|course|podcast|newsletter|wireframe|pages?|deliverables?)\b/i
    },
    {
      key: "functionality",
      label: "Features and functionality",
      description: "What should the deliverable do?",
      question: "What are the must-have features or actions the deliverable should support?",
      priority: 2,
      rule: "Looks for feature commitments, user actions, and common product capabilities.",
      pattern: /\b(?:include[sd]?|including|feature[sd]?|must have|should be able to|allow(?:s|ed)?|support(?:s|ed)?|functionality|(?:users?|customers?|visitors?|staff|members)\s+(?:can|may|must)\s+(?:browse|view|search|filter|order|purchase|buy|book|reserve|schedule|pay|checkout|check out|sign in|login|upload|download|create|edit|manage|track|contact|submit|access|share|save|compare|rate|review|register|message)|let users? (?:browse|view|search|filter|order|purchase|buy|book|reserve|schedule|pay|checkout|sign in|login|upload|download|create|edit|manage|track|contact|submit|access|share|save|compare|rate|review|register|message)|enable users? to (?:browse|view|search|filter|order|purchase|buy|book|reserve|schedule|pay|checkout|sign in|login|upload|download|create|edit|manage|track|contact|submit|access|share|save|compare|rate|review|register|message)|online ordering|booking|checkout|payment|search|filter|login|sign[- ]?in|upload|download|contact form|contact us|place orders?)\b/i
    },
    {
      key: "audience",
      label: "Audience",
      description: "Who is this for?",
      question: "Who is the intended audience or primary user?",
      priority: 3,
      rule: "Looks for a named audience, user group, or customer group.",
      pattern: /\b(?:target audience|intended audience|primary users?|customers?|clients?|end users?|visitors?|students?|employees?|staff|members|business owners|managers|administrators|volunteers|donors|patients|caregivers|parents|teachers|for (?:the )?(?:public|children|families|businesses|patients|teachers|developers|designers|beginners|subscribers))\b/i
    },
    {
      key: "timeline",
      label: "Timeline",
      description: "When is it due?",
      question: "What is the target delivery date, and are there any review milestones?",
      priority: 4,
      rule: "Looks for dates, durations, deadlines, milestones, or launch timing.",
      pattern: /\b(?:within|in)\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b|\b(?:by|before|on)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+\d{1,2})?(?:,?\s+20\d{2})?\b|\b(?:by|before|on)\s+\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+20\d{2}\b/i,
      vaguePattern: /\b(?:by the end of next month|by next week|by next month|quickly|soon|asap|urgent|as soon as possible|next week|next month|later this week|later this month|end of (?:this|next) (?:week|month|quarter)|early next month|in a few (?:days?|weeks?|months?)|by (?:eod|end of day|close of business))\b/i
    },
    {
      key: "responsibilities",
      label: "Responsibilities and assets",
      description: "Who provides content, images, and other materials?",
      question: "Who will provide the copy, images, and any other materials needed?",
      priority: 5,
      rule: "Looks for who will provide, create, write, supply, or own project materials.",
      pattern: /\b(?:i|we|you|client|team|they)(?:['’]ll)?\s+(?:(?:will|can|must|should|need to|are responsible for)\s+)?(?:provid(?:e|es|ed)|suppl(?:y|ies|ied)|handl(?:e|es|ed)|writ(?:e|es|ten)|wrote|creat(?:e|es|ed)|deliver(?:s|ed)?|send(?:s|ing)?|prepar(?:e|es|ed))\b|\b(?:provided|supplied|written|created|sent|prepared)\s+by\b|\b(?:assets|content|copy|images?|photos?|materials?)\s+(?:will come from|provided by|supplied by)\b|\bresponsible for\b/i
    },
    {
      key: "constraints",
      label: "Constraints",
      description: "Are there technical or platform requirements?",
      question: "Are there required platforms, devices, technologies, or other constraints?",
      priority: 6,
      rule: "Looks for named platforms, technologies, devices, compatibility, hosting, and technical requirements.",
      pattern: /\b(?:must use|built with|using|platform|browser|mobile|desktop|ios|android|wordpress|shopify|mailchimp|react|next\.?js|technology|technical|constraint|compatible|accessibility|cms|hosting|hosted|chrome|safari|firefox|gdpr|wcag|api)\b/i
    },
    {
      key: "acceptance",
      label: "Definition of done",
      description: "How will you decide the work is complete?",
      question: "What does a successful result look like, and who will approve it?",
      priority: 7,
      rule: "Looks for acceptance criteria, measurable outcomes, testing requirements, and approval.",
      pattern: /\b(?:done|definition of done|completion criteria|success(?:ful)? (?:means|looks like|is measured by|criteria)|accept(?:ance|ed)?|approv(?:e|es|ed|al)|sign[- ]?off|deliverable criteria|ready for launch|measur(?:e|ed|able)|pass(?:es|ed)? (?:the )?(?:tests?|testing)|(?:accessibility|automated|user|security|performance|usability)\s+testing|test(?:ing)? criteria|criteria|goal|target|milestone)\b/i
    },
    {
      key: "budget",
      label: "Budget",
      description: "What budget has been agreed?",
      question: "What budget range has been set for this project?",
      priority: 8,
      rule: "Looks for budget, price, payment, fee, quotation, or a currency amount.",
      pattern: /\b(?:budget|cost|price|pricing|fee|payment|paid|quote|quotation)\b|\$\s?\d|£\s?\d|€\s?\d|₹\s?\d/i
    }
  ];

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

  function firstMatch(sentences, pattern) {
    for (const sentence of sentences) {
      const expression = new RegExp(pattern.source, pattern.flags.replace("g", "").replace("y", ""));
      const match = expression.exec(sentence.text);
      if (match) return { sentence, match };
    }
    return null;
  }

  function analyzeRequest(text, selectedKeys = facets.map((facet) => facet.key)) {
    const selected = new Set(selectedKeys);
    const sentences = getSentences(text);
    const findings = [];
    const observedFacets = new Set();
    const seenVagueStarts = new Set();
    const selectedFacets = facets.filter((facet) => selected.has(facet.key));

    for (const facet of selectedFacets) {
      const result = firstMatch(sentences, facet.pattern);
      if (result) {
        observedFacets.add(facet.key);
        findings.push({
          facetKey: facet.key,
          status: "confirmed",
          title: `${facet.label}: mentioned in the request`,
          quote: result.sentence.text,
          evidence: result.match[0],
          start: result.sentence.start + result.match.index,
          length: result.match[0].length,
          priority: facet.priority,
          rule: facet.rule
        });
      }

      if (facet.vaguePattern) {
        const vagueResult = firstMatch(sentences, facet.vaguePattern);
        if (vagueResult) {
          observedFacets.add(facet.key);
          const evidence = vagueResult.match[0];
          const start = vagueResult.sentence.start + vagueResult.match.index;
          findings.push({
            facetKey: facet.key,
            status: "unclear",
            title: "Deadline is not specific",
            quote: evidence,
            evidence,
            start,
            length: evidence.length,
            priority: facet.priority,
            rule: "A vague timing phrase was found, but it does not identify a date or duration."
          });
          seenVagueStarts.add(start);
        }
      }
    }

    for (const vague of vagueTerms) {
      const expression = new RegExp(vague.pattern.source, vague.pattern.flags);
      let match;
      while ((match = expression.exec(text)) !== null) {
        if (!seenVagueStarts.has(match.index)) {
          findings.push({
            facetKey: null,
            status: "unclear",
            title: vague.label,
            quote: match[0],
            evidence: match[0],
            start: match.index,
            length: match[0].length,
            priority: 2,
            rule: "A subjective or imprecise term was found; ask for an example or measurable definition."
          });
          seenVagueStarts.add(match.index);
        }
        if (match[0].length === 0) expression.lastIndex++;
      }
    }

    for (const facet of selectedFacets) {
      if (!observedFacets.has(facet.key)) {
        findings.push({
          facetKey: facet.key,
          status: "missing",
          title: facet.description,
          quote: "",
          evidence: "",
          start: -1,
          length: 0,
          priority: facet.priority,
          rule: "No phrase in this category's rule list matched the request."
        });
      }
    }

    return findings.sort((a, b) => a.priority - b.priority || statusOrder(a.status) - statusOrder(b.status));
  }

  function statusOrder(status) {
    return { unclear: 0, confirmed: 1, missing: 2 }[status];
  }

  return { analyzeRequest, facets, vagueTerms };
});
