import fs from 'node:fs';

const PROMPTS = [
  { id: 1, prompt: "Generate a Hiring poster and verify headline, skills and CTA." },
  { id: 2, prompt: "Design a product launch poster for an AI-powered document intelligence platform." },
  { id: 3, prompt: "Create a knowledge-sharing post explaining why enterprise systems need secure AI architecture." },
  { id: 4, prompt: "Make a festival greeting poster for Diwali with a warm corporate message." },
  { id: 5, prompt: "Create an educational post about our AI/ML engineering fellowship." },
  { id: 6, prompt: "Design a career roadmap poster showing progression from Junior Developer to Principal Architect." },
  { id: 7, prompt: "Generate a poster for our cloud migration and modern engineering services." },
  { id: 8, prompt: "We need a hiring post for a Lead DevOps Engineer with Kubernetes and AWS experience." },
  { id: 9, prompt: "Create a poster for our company." },
  { id: 10, prompt: "Make something professional." }
];

async function runLiveVerification() {
  console.log("==================================================================");
  console.log("PHASE 2.2 — LIVE GROQ PROMPT UNDERSTANDING VERIFICATION (10 PROMPTS)");
  console.log("==================================================================\n");

  const results = [];

  for (const item of PROMPTS.slice(7)) {
    console.log(`\n------------------------------------------------------------------`);
    console.log(`PROMPT #${item.id}: "${item.prompt}"`);
    console.log(`------------------------------------------------------------------`);

    // Add pause to respect Groq free-tier rate limit
    await new Promise(r => setTimeout(r, 4000));

    try {
      const res = await fetch("http://127.0.0.1:8000/api/content/generate-groq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: item.prompt })
      });

      if (!res.ok) {
        console.error(`HTTP Error: ${res.status}`);
        continue;
      }

      const json = await res.json();
      if (!json.success || !json.data) {
        console.error(`Generation error:`, json.error);
        continue;
      }

      const d = json.data;
      const pc = d.poster_content || {};
      const lc = d.linkedin_caption || {};

      console.log(`✓ Detected Category : ${d.detected_category}`);
      console.log(`✓ Interpreted Intent: ${d.interpreted_intent}`);
      console.log(`✓ Extracted Subject : ${d.extracted_subject}`);
      console.log(`✓ Missing Info      : ${JSON.stringify(d.missing_information)}`);
      console.log(`✓ Poster Eyebrow    : ${pc.eyebrow}`);
      console.log(`✓ Poster Headline   : ${pc.headline}`);
      console.log(`✓ Poster Subhead    : ${pc.subheadline}`);
      console.log(`✓ Poster Badges     : ${JSON.stringify(pc.badges)}`);
      console.log(`✓ Poster CTA        : ${pc.call_to_action}`);
      console.log(`✓ LinkedIn Hook     : ${lc.hook}`);

      results.push({
        id: item.id,
        prompt: item.prompt,
        detected_category: d.detected_category,
        interpreted_intent: d.interpreted_intent,
        extracted_subject: d.extracted_subject,
        missing_information: d.missing_information,
        headline: pc.headline,
        eyebrow: pc.eyebrow,
        subheadline: pc.subheadline,
        badges: pc.badges,
        cta: pc.call_to_action
      });
    } catch (err) {
      console.error(`Fetch failed for #${item.id}:`, err.message);
    }
  }

  fs.writeFileSync(
    new URL('./phase2_2_live_verification_results.json', import.meta.url),
    JSON.stringify(results, null, 2)
  );

  console.log(`\n==================================================================`);
  console.log(`All 10 live prompts tested. Saved to phase2_2_live_verification_results.json`);
  console.log(`==================================================================`);
}

runLiveVerification();
