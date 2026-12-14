import { groqService } from '../frontend/src/services/groqService.js';
import { readFileSync } from 'fs';

// Read API key from frontend/.env
const envText = readFileSync('./frontend/.env', 'utf-8');
const keyMatch = envText.match(/VITE_GROQ_API_KEY=([^\s]+)/);
const apiKey = keyMatch ? keyMatch[1] : '';

if (apiKey) {
  process.env.VITE_GROQ_API_KEY = apiKey;
}

console.log('Testing Live Groq API Dual-Output generation...');

async function run() {
  const res = await groqService.generatePostAndImagePrompt(
    'AI-powered business automation',
    { companyName: 'InfiniteTech AI', websiteUrl: 'www.infinitetechai.com' },
    false,
    'services'
  );

  console.log('Success:', res.success);
  if (!res.success) {
    console.error('Error:', res.error);
    process.exit(1);
  }

  console.log('\n--- DUAL OUTPUT CONTRACT ---');
  console.log('Category:', res.dual_output.category);
  console.log('Platform:', res.dual_output.platform);

  console.log('\n[POSTER CONTENT]');
  console.log('Eyebrow:', res.dual_output.poster_content.eyebrow);
  console.log('Headline:', res.dual_output.poster_content.headline);
  console.log('Subheadline:', res.dual_output.poster_content.subheadline);
  console.log('Key Message:', res.dual_output.poster_content.key_message);
  console.log('Highlight Metric:', res.dual_output.poster_content.highlight_metric);
  console.log('Badges:', res.dual_output.poster_content.badges);
  console.log('CTA:', res.dual_output.poster_content.call_to_action);
  console.log('Image Prompt:', res.dual_output.poster_content.image_prompt);

  console.log('\n[LINKEDIN CAPTION]');
  console.log('Hook:', res.dual_output.linkedin_caption.hook);
  console.log('Body:', res.dual_output.linkedin_caption.body);
  console.log('Key Points:', res.dual_output.linkedin_caption.key_points);
  console.log('CTA:', res.dual_output.linkedin_caption.call_to_action);
  console.log('Hashtags:', res.dual_output.linkedin_caption.hashtags);

  console.log('\n[FORMATTED LEGACY CAPTION]');
  console.log(res.data.caption);
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
