import { groqService } from '../frontend/src/services/groqService.js';
import { readFileSync } from 'fs';

const envText = readFileSync('./frontend/.env', 'utf-8');
const keyMatch = envText.match(/VITE_GROQ_API_KEY=([^\s]+)/);
if (keyMatch) process.env.VITE_GROQ_API_KEY = keyMatch[1];

async function testHiringLive() {
  console.log('Testing Live Groq Hiring Dual-Output...');
  const res = await groqService.generatePostAndImagePrompt(
    'Senior AI/ML Systems Engineer',
    { companyName: 'InfiniteTech AI' },
    false,
    'hiring',
    {} // No salary provided by user!
  );

  console.log('Success:', res.success);
  console.log('Headline (Role):', res.dual_output.poster_content.headline);
  console.log('Highlight Metric (Salary):', res.dual_output.poster_content.highlight_metric);
  console.log('Legacy Salary Field:', res.data.salary);
  console.log('Badges (Tech Stack):', res.dual_output.poster_content.badges);
  console.log('Caption Hook:', res.dual_output.linkedin_caption.hook);
  console.log('Caption Key Points count:', res.dual_output.linkedin_caption.key_points.length);
  console.log('Caption Hashtags:', res.dual_output.linkedin_caption.hashtags);
}

testHiringLive().catch(err => {
  console.error(err);
  process.exit(1);
});
