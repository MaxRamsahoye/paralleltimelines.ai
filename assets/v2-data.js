/* Parallel Timelines v2: threat models and interventions.
 *
 * Illustrative judgements, not forecasts. Edit freely and send a pull request.
 *
 * Threat priority at window W (years until RSI):
 *   severity × reach(W) × unprepared(W)
 *   reach(W)      = 1 for threats that arrive with RSI;
 *                   otherwise the share of the threat's ramp-up completed before RSI:
 *                   clamp((W − onset) / ramp, 0, 1)
 *   unprepared(W) = exp(−W / prep), where prep is the years needed to build defences
 * Shares are normalised to 100%.
 *
 * Intervention priority at W:
 *   Σ threat share × how much it addresses that threat (0–1) × fit(W)
 *   fit(W) = 1 if lead ≤ W, else 0.1 (most of its value lands after the point of no return)
 */

window.PT2 = {
  NOW: 2026.97,

  threats: [
    { id: "loc", name: "Loss of control", long: "Misaligned AI takeover or loss of human control", withRSI: true, sev: 5, prep: 8,
      why: "The defining risk of an intelligence explosion. Alignment and control need years of work, so the shorter the window, the less prepared we are." },
    { id: "pow", name: "Power concentration", long: "AI-enabled coups and seizure of control by a small group", withRSI: true, sev: 4.5, prep: 5,
      why: "Whoever commands the first superhuman AI workforce could take control. The safeguards are institutional, so they need time to build." },
    { id: "race", name: "Race & conflict", long: "Great-power race dynamics and AI-triggered conflict", withRSI: true, sev: 4, prep: 4,
      why: "A tight race near RSI rules out slowing down and invites pre-emptive strikes. Deals and channels take a few years to set up." },
    { id: "theft", name: "Weight theft", long: "Theft and proliferation of frontier model weights", withRSI: true, sev: 3.5, prep: 3,
      why: "Stolen weights turn a lead into a free-for-all just as stakes peak. Top-tier security can be reached in a few years, so this fades as the window grows." },
    { id: "bio", name: "Bio misuse", long: "AI-assisted biological weapons", withRSI: false, sev: 4, onset: 1, ramp: 2, prep: 4,
      why: "Uplift to bad actors is arriving now, well before RSI. It matters in almost every window." },
    { id: "cyber", name: "Cyber misuse", long: "AI-enabled cyberattacks on critical infrastructure", withRSI: false, sev: 3, onset: 0, ramp: 1, prep: 2,
      why: "Already here, and defences can be built quickly, so it ranks high only in short windows." },
    { id: "grad", name: "Gradual disempowerment", long: "Slow erosion of human agency, shared understanding and democratic control", withRSI: false, sev: 3.5, onset: 4, ramp: 6, prep: 10,
      why: "A slow-burn threat. It only has time to mature in long windows, and it is the hardest to prepare for." },
    { id: "econ", name: "Economic disruption", long: "Rapid labour displacement and destabilising inequality", withRSI: false, sev: 2.5, onset: 2, ramp: 4, prep: 6,
      why: "Builds over several years of automation before RSI. It feeds instability and the politics of every other response." },
  ],

  interventions: [
    { id: "control", name: "AI control & monitoring", lead: 1, a: { loc: 1, pow: 0.3 },
      what: "Protocols that stop possibly-misaligned models from causing harm: trusted monitoring, auditing, restricted permissions for AI doing AI research." },
    { id: "internal", name: "Internal-deployment oversight", lead: 1, a: { loc: 0.6, pow: 0.8 },
      what: "Oversight of what labs run internally: who can use the strongest models, for what, with what logging." },
    { id: "evals", name: "Dangerous-capability evals", lead: 1, a: { loc: 0.5, bio: 0.5, cyber: 0.5, theft: 0.2 },
      what: "Tests for autonomy, deception, cyber offence and bio uplift, tied to deployment decisions." },
    { id: "transparency", name: "Transparency & whistleblowers", lead: 1, a: { loc: 0.5, pow: 0.6, race: 0.2 },
      what: "Mandatory reporting of model specs, safety cases and internal use, with protection for employees who speak up." },
    { id: "channels", name: "US–China crisis channels", lead: 1, a: { race: 1, loc: 0.3 },
      what: "Hotlines, shared incident definitions and scientist-to-scientist trust between the leading AI powers." },
    { id: "cyber", name: "Defensive cyber acceleration", lead: 1, a: { cyber: 1, theft: 0.4 },
      what: "Getting AI to defenders first: automated vulnerability discovery and patching for critical systems and the labs themselves." },
    { id: "autoalign", name: "Automated alignment research", lead: 2, a: { loc: 1 },
      what: "Preparing to hand safety research to AI systems at the same time as capabilities research is handed over." },
    { id: "coup", name: "Anti-coup safeguards", lead: 2, a: { pow: 1 },
      what: "Multi-party control of the strongest systems, AI that refuses to help seize power, audits for hidden loyalties." },
    { id: "compute", name: "Chip tracking & export controls", lead: 2, a: { race: 0.6, theft: 0.5 },
      what: "Chip location verification, know-your-customer rules for compute, registries of large clusters." },
    { id: "bio", name: "Biosecurity hardening", lead: 2, a: { bio: 1 },
      what: "Universal DNA-synthesis screening, early-warning surveillance, stockpiles of protective equipment." },
    { id: "security", name: "Model-weight security (SL4–5)", lead: 3, a: { theft: 1, race: 0.4, pow: 0.2 },
      what: "Securing frontier weights and algorithmic secrets against state actors and insiders." },
    { id: "treaty", name: "Verified slowdown agreement", lead: 3, a: { race: 1, loc: 0.7, theft: 0.3 },
      what: "A negotiated, verifiable deal to pace frontier development, buying time for everything else." },
    { id: "epistemics", name: "Epistemic infrastructure", lead: 3, a: { grad: 1, pow: 0.3 },
      what: "AI tools for forecasting, deliberation and sense-making that help publics and governments keep up." },
    { id: "transition", name: "Economic transition safety nets", lead: 3, a: { econ: 1, grad: 0.4 },
      what: "Transition income, public stakes in AI wealth, retraining that matches reality." },
    { id: "interp", name: "Interpretability science", lead: 5, a: { loc: 1 },
      what: "Understanding what networks compute well enough to detect deception or hidden goals before deployment." },
    { id: "pipeline", name: "Researcher pipelines", lead: 5, a: { loc: 0.6, grad: 0.2 },
      what: "Training a new generation of alignment and governance researchers." },
  ],

  presets: [
    { label: "1 yr", w: 1 },
    { label: "3 yrs", w: 3 },
    { label: "6 yrs", w: 6 },
    { label: "10 yrs", w: 10 },
    { label: "15 yrs", w: 15 },
  ],
};
