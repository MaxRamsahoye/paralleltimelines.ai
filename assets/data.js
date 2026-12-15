/* Parallel Timelines — content model.
 *
 * Scores are illustrative judgements (0–3) meant to make the structure of the
 * argument visible and arguable. They are not a forecast. Edit freely and send
 * a pull request.
 *
 *   0  little or no value in this timeline
 *   1  some value
 *   2  substantial value
 *   3  among the most valuable things to do in this timeline
 */

window.PT = window.PT || {};

PT.START_YEAR = 2026;
PT.END_YEAR = 2046;

PT.timelines = [
  {
    id: "T1",
    name: "Sprint",
    window: "2027–2028",
    year: 2028,
    spread: 0.8,
    weight: 15,
    blurb:
      "AI research is automated within two years. Only what already exists matters: the people inside frontier labs, authorities already on the books, safety techniques that work on today's models, relationships already in place.",
    leverage: "Lab staff · Heads of government · Existing safety teams",
  },
  {
    id: "T2",
    name: "Rush",
    window: "2029–2031",
    year: 2030,
    spread: 1.0,
    weight: 25,
    blurb:
      "Roughly one political term. Enough time for one or two major laws, a working US–China channel and real security hardening. Not enough to train a generation of researchers or build a treaty organisation from scratch.",
    leverage: "Legislators · Lab leadership · Security agencies",
  },
  {
    id: "T3",
    name: "Stride",
    window: "2032–2036",
    year: 2034,
    spread: 1.6,
    weight: 25,
    blurb:
      "The world many forecasts cluster around. Long enough for institutions to be built and for verification technology to mature. Short enough that those institutions must be designed for automated AI R&D from day one.",
    leverage: "Governments · Standards bodies · Diplomats · Funders",
  },
  {
    id: "T4",
    name: "Long Haul",
    window: "2037–2045",
    year: 2040,
    spread: 2.4,
    weight: 20,
    blurb:
      "Bottlenecks in compute, data, energy and insight slow the last steps. A decade or more: time for a science of alignment, for treaties, for a new generation. The danger is complacency, and bad institutions locking in before the stakes are clear.",
    leverage: "Researchers · Educators · International institutions",
  },
  {
    id: "T5",
    name: "Plateau",
    window: "after 2045",
    year: 2049,
    spread: 2.0,
    weight: 15,
    blurb:
      "Scaling stalls and AI diffuses like a normal technology, over decades. Existential-scale risk recedes, but misuse, concentrated power, eroded shared understanding and labour shocks remain. The worst mistake here is to have spent all our credibility on alarms that never rang.",
    leverage: "Civil society · Regulators · Public-interest technologists",
  },
];

PT.categories = {
  TEC: "Technical safety",
  SEC: "Security",
  DOM: "Domestic governance",
  INT: "International",
  CMP: "Compute",
  RES: "Societal resilience",
  FLD: "Field-building",
};

/* lead: years from a serious start until the intervention reliably pays off. */
PT.interventions = [
  {
    id: "control",
    short: "AI control",
    name: "AI control & monitoring of internal deployments",
    cat: "TEC",
    lead: 1,
    v: [3, 3, 2, 2, 1],
    what:
      "Protocols that keep possibly-misaligned models from causing harm even if they try: trusted monitoring, untrusted-model auditing, restricted permissions for agents doing AI research.",
    profile:
      "Works with today's models and today's labs, so it is the main technical lever in Sprint and Rush. Its value shrinks as alignment science matures in longer worlds.",
  },
  {
    id: "evals",
    short: "Evaluations",
    name: "Dangerous-capability & propensity evaluations",
    cat: "TEC",
    lead: 1,
    v: [3, 3, 2, 2, 2],
    what:
      "Third-party and in-house tests for autonomy, cyber offence, bio uplift, deception and sabotage, with results tied to deployment decisions.",
    profile:
      "Cheap, fast and useful everywhere, because evaluations are also how we find out which timeline we are in.",
  },
  {
    id: "cot",
    short: "Legible reasoning",
    name: "Preserve legible reasoning (chain-of-thought monitorability)",
    cat: "TEC",
    lead: 1,
    v: [3, 3, 2, 1, 1],
    what:
      "Norms and commitments against training pressures that make model reasoning unreadable, plus tooling that monitors that reasoning at scale.",
    profile:
      "A fragile window: very valuable while frontier models still think in readable text, less so if architectures change in slower worlds.",
  },
  {
    id: "autoalign",
    short: "Automated alignment",
    name: "Automated alignment research",
    cat: "TEC",
    lead: 2,
    v: [2, 3, 3, 2, 1],
    what:
      "Building the scaffolds, datasets and trust needed to hand safety research to AI systems at the same time as capabilities research is handed over.",
    profile:
      "Peaks in Rush and Stride, where AI research is automated but there is still time to point some of it at safety.",
  },
  {
    id: "interp",
    short: "Interpretability",
    name: "Fundamental interpretability science",
    cat: "TEC",
    lead: 5,
    v: [0, 1, 2, 3, 3],
    what:
      "Understanding what networks compute well enough to check for deception, hidden goals or dangerous knowledge before deployment.",
    profile:
      "A long-lead bet. It matures too late for Sprint, but could be decisive in Long Haul. The case for starting now rests on the slow worlds.",
  },
  {
    id: "weights",
    short: "Weight security",
    name: "Model-weight & algorithmic-secret security",
    cat: "SEC",
    lead: 3,
    v: [2, 3, 3, 2, 1],
    what:
      "Moving frontier labs toward the highest security levels (RAND SL4–SL5) against theft by state actors and insiders.",
    profile:
      "Reaching the top tiers takes years, so Sprint gets only partial benefit. It is critical in Rush and Stride, where theft would turn a narrow lead into an all-out race.",
  },
  {
    id: "internal",
    short: "Internal-deployment gov.",
    name: "Governance of internal deployment",
    cat: "SEC",
    lead: 1,
    v: [3, 3, 2, 1, 1],
    what:
      "Board-level and regulatory oversight of what labs run internally: who can use the strongest models, for what, and with what logging.",
    profile:
      "In short worlds the most dangerous AI never leaves the building, so this is where takeover risk and power-grab risk both sit.",
  },
  {
    id: "transparency",
    short: "Transparency",
    name: "Frontier transparency & whistleblower protection",
    cat: "DOM",
    lead: 1,
    v: [3, 3, 3, 2, 2],
    what:
      "Required public reporting of model specs, safety cases, internal usage and incidents, with legal protection for employees who raise concerns.",
    profile:
      "Robust: cheap to pass, quick to act, and it improves every later decision, including working out which timeline we are in.",
  },
  {
    id: "playbooks",
    short: "Crisis playbooks",
    name: "Pre-drafted crisis playbooks & emergency authorities",
    cat: "DOM",
    lead: 1,
    v: [3, 3, 2, 1, 1],
    what:
      "Decision memos, legal analyses and tabletop-tested response plans written before they are needed, covering lab nationalisation, compute pauses and incident response.",
    profile:
      "In a Sprint world the plan that already sits on someone's desk is the plan that gets used.",
  },
  {
    id: "govcap",
    short: "Government capacity",
    name: "Government technical capacity",
    cat: "DOM",
    lead: 3,
    v: [1, 2, 3, 3, 2],
    what:
      "Hiring, clearing and keeping top AI talent inside governments and safety institutes, with real compute and real access.",
    profile:
      "Takes years to build and pays off across the middle and long timelines, so almost every other governance lever depends on it.",
  },
  {
    id: "liability",
    short: "Liability & licensing",
    name: "Liability, licensing & audit regimes",
    cat: "DOM",
    lead: 4,
    v: [0, 1, 2, 3, 3],
    what:
      "Durable legal machinery: strict liability for catastrophic harms, licensing for frontier training, an accredited audit ecosystem.",
    profile:
      "Slow to legislate and slower to build case law. Little help in short worlds, but it becomes the backbone of governance in slow ones.",
  },
  {
    id: "powerconc",
    short: "Anti-power-grab safeguards",
    name: "Safeguards against AI-enabled power concentration",
    cat: "DOM",
    lead: 2,
    v: [3, 3, 3, 2, 2],
    what:
      "Checks on any single actor commanding AI workforces: multi-party control of the strongest systems, AI that refuses to help with coups, audits for secret loyalties.",
    profile:
      "Robust, and most valuable in fast worlds, where a handful of people could hold an army of superintelligences for months.",
  },
  {
    id: "chips",
    short: "Chip tracking",
    name: "Export-control enforcement & chip tracking",
    cat: "CMP",
    lead: 2,
    v: [2, 3, 3, 2, 1],
    what:
      "Location verification, know-your-customer rules for compute, anti-smuggling enforcement, registries of large clusters.",
    profile:
      "Makes later agreements enforceable. Strongest in Rush and Stride, where the compute stock that matters is still being built.",
  },
  {
    id: "verify",
    short: "Verification R&D",
    name: "Verification R&D (hardware-enabled mechanisms)",
    cat: "CMP",
    lead: 4,
    v: [0, 1, 3, 3, 2],
    what:
      "On-chip attestation, inference-only verification and datacenter inspection methods that let rivals trust each other's compliance.",
    profile:
      "The classic case of starting early: it is nearly useless in Sprint, but international agreements in Stride and Long Haul depend on it.",
  },
  {
    id: "channels",
    short: "US–China channels",
    name: "US–China crisis channels & track-2 dialogue",
    cat: "INT",
    lead: 1,
    v: [2, 3, 3, 2, 2],
    what:
      "Standing hotlines, shared incident taxonomies and trusted scientist-to-scientist relationships between the leading AI powers.",
    profile:
      "Relationships take time to build but cost little to keep up, and they are needed in every world where a deal or a crisis happens.",
  },
  {
    id: "treaty",
    short: "Slowdown agreement",
    name: "Verified international slowdown agreement",
    cat: "INT",
    lead: 3,
    v: [1, 2, 3, 3, 1],
    what:
      "A negotiated deal to cap or pace frontier development, backed by verification and by mutual ability to enforce it.",
    profile:
      "Hard to finish in Sprint and less urgent in Plateau. Its value peaks in the middle worlds, where there is time to negotiate and the danger is clear.",
  },
  {
    id: "institutions",
    short: "Intl. institutions",
    name: "International AI institutions",
    cat: "INT",
    lead: 6,
    v: [0, 1, 2, 3, 2],
    what:
      "IAEA-style bodies with inspection powers, shared evaluation centres and multilateral compute facilities.",
    profile:
      "The slowest lever on the map. Starting it is a bet on Long Haul, and the bet is cheapest to place early.",
  },
  {
    id: "bio",
    short: "Biosecurity",
    name: "Biosecurity hardening",
    cat: "RES",
    lead: 2,
    v: [2, 3, 3, 3, 3],
    what:
      "Universal DNA-synthesis screening, metagenomic early warning, stockpiles of next-generation protective equipment, faster medical countermeasures.",
    profile:
      "Robust: AI-assisted bio misuse is dangerous in every timeline, including the Plateau.",
  },
  {
    id: "cyber",
    short: "Defensive cyber",
    name: "Defensive cyber acceleration",
    cat: "RES",
    lead: 1,
    v: [3, 3, 3, 2, 2],
    what:
      "Getting AI to defenders first: automated vulnerability discovery and patching for critical infrastructure and for the labs themselves.",
    profile:
      "Robust and urgent: offensive AI cyber capability arrives early in every timeline.",
  },
  {
    id: "epistemics",
    short: "Epistemic infrastructure",
    name: "Epistemic infrastructure",
    cat: "RES",
    lead: 3,
    v: [1, 2, 3, 3, 3],
    what:
      "AI tools for forecasting, deliberation, fact-checking and sense-making that help publics and governments keep up with change.",
    profile:
      "Compounds over time, and protects against the slow erosion of shared reality that every timeline risks.",
  },
  {
    id: "transition",
    short: "Economic transition",
    name: "Economic transition & labour safety nets",
    cat: "RES",
    lead: 3,
    v: [1, 2, 3, 3, 3],
    what:
      "Policy groundwork for rapid automation: transition income, sovereign or public stakes in AI wealth, retraining that matches reality.",
    profile:
      "Needed in every world where AI arrives, and the main political fight in slow worlds.",
  },
  {
    id: "pipeline",
    short: "Researcher pipelines",
    name: "New-researcher pipelines (PhDs, fellowships)",
    cat: "FLD",
    lead: 5,
    v: [0, 1, 2, 3, 3],
    what:
      "Training the next generation of alignment and governance researchers from scratch.",
    profile:
      "A classic long-timeline bet. It takes half a decade to produce senior people, too slow for short worlds and decisive in long ones.",
  },
  {
    id: "midcareer",
    short: "Mid-career transitions",
    name: "Mid-career rapid transitions",
    cat: "FLD",
    lead: 1,
    v: [2, 3, 2, 1, 1],
    what:
      "Moving experienced engineers, lawyers, diplomats and security professionals into AI safety work within months.",
    profile:
      "The field-building lever that works on short timelines: senior talent that is useful almost immediately.",
  },
  {
    id: "coalition",
    short: "Coalitions",
    name: "Public understanding & broad coalitions",
    cat: "FLD",
    lead: 2,
    v: [1, 2, 3, 3, 2],
    what:
      "Building a durable, cross-partisan public constituency for AI safety and governance, rather than one-off moments of alarm.",
    profile:
      "Slow to build and easy to burn. It is needed for every major governance move in the middle and long worlds.",
  },
];

PT.presets = {
  even: { label: "Even", w: [20, 20, 20, 20, 20] },
  short: { label: "Short-leaning", w: [35, 35, 15, 10, 5] },
  median: { label: "Median-centred", w: [10, 25, 35, 20, 10] },
  long: { label: "Long-leaning", w: [5, 10, 25, 35, 25] },
  default: { label: "Site default", w: [15, 25, 25, 20, 15] },
};

PT.signposts = [
  {
    sign: "AI agents reliably finish multi-week software projects without human help",
    toward: [0, 1],
    note: "The step just before automated AI R&D.",
  },
  {
    sign: "Frontier labs report that most research code is written and run by AI",
    toward: [0],
    note: "The internal research loop is closing.",
  },
  {
    sign: "The doubling time of AI task horizons drops below four months",
    toward: [0, 1],
    note: "Progress is speeding up, not just continuing.",
  },
  {
    sign: "Frontier training compute grows under 2× a year for two years running",
    toward: [3, 4],
    note: "The main input to the trend is slowing.",
  },
  {
    sign: "AI revenue falls well short of capital spending; datacenter builds are cancelled",
    toward: [3, 4],
    note: "The money is running out before the capabilities arrive.",
  },
  {
    sign: "Benchmarks saturate but real-world task performance stalls",
    toward: [3, 4],
    note: "Tests and reality are drifting apart.",
  },
  {
    sign: "A large jump in sample efficiency or continual learning",
    toward: [0, 1, 2],
    note: "A new path that is less dependent on compute.",
  },
  {
    sign: "A serious AI incident triggers emergency governance",
    toward: [],
    note: "Changes how tractable many interventions are, not which timeline we are in. Re-score the map.",
  },
];
