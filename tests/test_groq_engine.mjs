/**
 * Phase 1 Test Suite: Groq AI Content Generation Engine
 * Tests dual-output schema, prompt generation, JSON repair, factual accuracy constraints,
 * all 7 category paths, and legacy backward compatibility.
 */

import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';
import { validateDualOutput, normalizeDualOutput, toLegacyPostFormat, formatLinkedInCaption } from '../frontend/src/services/groqSchema.js';
import { buildGroqSystemPrompt, buildGroqUserPrompt, CATEGORY_PROMPTS } from '../frontend/src/services/groqPrompts.js';
import { groqService } from '../frontend/src/services/groqService.js';

describe('Groq AI Dual-Output Engine — Phase 1 Test Suite', () => {

  // 1. Valid structured Groq response
  test('1. Valid structured Groq response conforms to contract', () => {
    const mockGroqResponse = {
      category: 'services',
      topic: 'AI-powered business automation',
      platform: 'linkedin',
      poster_content: {
        eyebrow: 'BUSINESS AUTOMATION',
        headline: 'Turn Repetitive Work Into Intelligent Workflows',
        subheadline: 'Build smarter operations with AI-powered automation.',
        key_message: 'Less manual work. More time for meaningful work.',
        highlight_metric: null,
        badges: ['AI Workflows', 'Process Automation', 'Intelligent Systems'],
        call_to_action: 'Explore AI Automation',
        visual_concept: 'Abstract 3D workflow automation network with connected digital nodes',
        image_prompt: 'A premium enterprise technology visual showing connected workflow nodes, subtle depth, clean composition, no text, no letters, no logos.'
      },
      linkedin_caption: {
        hook: 'What if your team could spend less time on repetitive work?',
        body: [
          'Many businesses still depend on manual processes that slow down operations.',
          'AI-powered automation can help streamline repetitive workflows and improve operational visibility.'
        ],
        key_points: [
          'Automate repetitive tasks.',
          'Connect business workflows.',
          'Improve operational visibility.'
        ],
        call_to_action: "Interested in exploring AI-powered automation? Let's connect.",
        hashtags: ['#ArtificialIntelligence', '#BusinessAutomation', '#DigitalTransformation']
      },
      generation_metadata: {
        content_type: 'educational',
        tone: 'professional',
        target_audience: 'business_decision_makers'
      }
    };

    const validation = validateDualOutput(mockGroqResponse);
    assert.equal(validation.valid, true);
    assert.equal(validation.errors.length, 0);

    const normalized = normalizeDualOutput(mockGroqResponse, 'AI-powered business automation', 'services');
    assert.equal(normalized.category, 'services');
    assert.equal(normalized.poster_content.headline, 'Turn Repetitive Work Into Intelligent Workflows');
    assert.equal(normalized.poster_content.badges.length, 3);
    assert.equal(normalized.linkedin_caption.hashtags.length, 3);
  });

  // 2. Missing optional fields handled gracefully
  test('2. Missing optional fields handled with resilient defaults', () => {
    const sparseInput = {
      poster_content: {
        headline: 'Autonomous Cloud Modernization'
      },
      linkedin_caption: {
        hook: 'Is legacy architecture holding your team back?'
      }
    };

    const normalized = normalizeDualOutput(sparseInput, 'Cloud Modernization', 'services');
    assert.equal(normalized.poster_content.headline, 'Autonomous Cloud Modernization');
    assert.equal(normalized.poster_content.highlight_metric, null);
    assert.ok(normalized.poster_content.badges.length >= 3);
    assert.ok(normalized.linkedin_caption.body.length >= 2);
    assert.ok(normalized.linkedin_caption.key_points.length >= 3);
    assert.ok(normalized.linkedin_caption.hashtags.length >= 3);
  });

  // 3. Invalid JSON response detection
  test('3. Invalid JSON response identified by validator', () => {
    const invalidInput = { some_other_field: 'no dual output' };
    const validation = validateDualOutput(invalidInput);
    assert.equal(validation.valid, false);
    assert.ok(validation.errors.some(e => e.includes('poster_content')));
  });

  // 4. Malformed JSON recovery and fence stripping
  test('4. Malformed JSON recovery from Markdown fences and trailing commas', () => {
    const rawFenced = "```json\n{\n  \"poster_content\": {\n    \"headline\": \"Fenced Headline\",\n  },\n  \"linkedin_caption\": {\n    \"hook\": \"Fenced Hook\",\n  },\n}\n```";
    const extracted = groqService.extractAndParseJson(rawFenced);
    assert.ok(extracted !== null);
    assert.equal(extracted.poster_content.headline, 'Fenced Headline');
  });

  // 5. All seven category-specific generation paths
  test('5. All 7 categories produce valid specialized system prompts', () => {
    const categories = ['hiring', 'product', 'knowledge', 'services', 'festival', 'education', 'career-roadmap'];
    for (const cat of categories) {
      assert.ok(CATEGORY_PROMPTS[cat], `Missing prompt for ${cat}`);
      const prompt = buildGroqSystemPrompt(cat);
      assert.ok(prompt.includes(cat), `Prompt must include category ${cat}`);
      assert.ok(prompt.includes('poster_content'));
      assert.ok(prompt.includes('linkedin_caption'));
    }
  });

  // 6. Poster content remains concise
  test('6. Poster content adheres to concise word count bounds', () => {
    const sample = normalizeDualOutput({
      poster_content: {
        headline: 'Scale Microservices Fast Without Infrastructure Lag',
        subheadline: 'Eliminate manual cloud provisioning bottlenecks with autonomous self-healing microservice clusters.',
        badges: ['Kubernetes', 'Terraform IaC', 'Event Mesh'],
        call_to_action: 'Explore Blueprint'
      },
      linkedin_caption: { hook: 'Sample hook', body: ['Body line'] }
    });

    const headlineWords = sample.poster_content.headline.split(/\s+/).length;
    assert.ok(headlineWords >= 3 && headlineWords <= 14, `Headline word count was ${headlineWords}`);
    sample.poster_content.badges.forEach(b => {
      assert.ok(b.split(/\s+/).length <= 4, `Badge was too long: ${b}`);
    });
  });

  // 7. LinkedIn caption contains hook, body, key points, CTA, and hashtags
  test('7. LinkedIn caption formats complete professional feed post', () => {
    const captionObj = {
      hook: '70% of enterprise AI models fail to scale past prototype.',
      body: [
        'The bottleneck is rarely the model weights—it is the fragile plumbing connecting data pipelines.',
        'When infrastructure requires manual intervention, throughput collapses under real-world concurrency.'
      ],
      key_points: [
        'Deploy active-active vector indexing with sub-10ms query latency.',
        'Enforce automated CI/CD canary rollouts with instant rollback triggers.',
        'Implement real-time telemetry anomaly alerts before customers notice degradation.'
      ],
      call_to_action: "How is your engineering team handling model scalability? Let's discuss in the comments.",
      hashtags: ['#ArtificialIntelligence', '#MachineLearning', '#SystemArchitecture', '#MLOps']
    };

    const formatted = formatLinkedInCaption(captionObj, { companyName: 'InfiniteTech AI' });
    assert.ok(formatted.includes('70% of enterprise AI models'));
    assert.ok(formatted.includes('Key Highlights:'));
    assert.ok(formatted.includes('• Deploy active-active vector indexing'));
    assert.ok(formatted.includes('#ArtificialIntelligence'));
    assert.ok(formatted.includes('Follow InfiniteTech AI'));
  });

  // 8. Missing salary is not invented in hiring content
  test('8. Missing salary is preserved as null and not fabricated', () => {
    const unconstrainedUserPrompt = buildGroqUserPrompt('Junior AI Developer', 'hiring', {}, '', {});
    assert.ok(unconstrainedUserPrompt.includes('No specific salary, metrics') && unconstrainedUserPrompt.includes('Do not invent any!'));

    const normalized = normalizeDualOutput({
      poster_content: { headline: 'Junior AI Developer' },
      linkedin_caption: { hook: 'Looking for a Junior AI Developer.' }
    }, 'Junior AI Developer', 'hiring');

    assert.equal(normalized.poster_content.highlight_metric, null);
    const legacy = toLegacyPostFormat(normalized, 'Junior AI Developer');
    assert.equal(legacy.salary, null);
  });

  // 9. Missing metrics are not fabricated in services content
  test('9. Missing metrics in enterprise services are kept null', () => {
    const normalized = normalizeDualOutput({
      poster_content: { headline: 'Cloud Migration Consulting' },
      linkedin_caption: { hook: 'Planning a database migration?' }
    }, 'Cloud Migration Consulting', 'services');

    assert.equal(normalized.poster_content.highlight_metric, null);
  });

  // 10. Product features are cleanly structured
  test('10. Product features mapped to structured badges and legacy keyPoints', () => {
    const normalized = normalizeDualOutput({
      poster_content: {
        headline: 'SkyPro Enterprise Agent Platform',
        badges: ['Sub-10ms Inference', 'Zero Data Retention', 'Autonomous SRE']
      },
      linkedin_caption: {
        hook: 'Meet the next-generation multi-agent execution framework.',
        key_points: ['Sub-10ms neural edge inference.', 'Strict tenant data isolation.', 'Automated failover workflows.']
      }
    }, 'SkyPro Platform', 'product');

    const legacy = toLegacyPostFormat(normalized, 'SkyPro Platform');
    assert.equal(legacy.features.length, 3);
    assert.equal(legacy.features[0].title, 'Sub-10ms Inference');
    assert.ok(legacy.features[0].desc.includes('Sub-10ms'));
  });

  // 11. Image prompts do not request text or logos
  test('11. Image prompts strictly ban letters, typography, and watermarks', () => {
    const normalized = normalizeDualOutput({
      poster_content: {
        headline: 'FinOps Cloud Rightsizing',
        image_prompt: 'A futuristic datacenter with text saying InfiniteTech AI, big letters on wall, company logo in corner'
      },
      linkedin_caption: { hook: 'Is cloud waste eating into your budget?' }
    }, 'FinOps', 'services');

    const imgP = normalized.poster_content.image_prompt.toLowerCase();
    assert.ok(imgP.includes('no text'), 'Prompt must require no text');
    assert.ok(imgP.includes('no letters'), 'Prompt must require no letters');
    assert.ok(imgP.includes('no logos'), 'Prompt must require no logos');
    assert.ok(!imgP.includes('with text saying'), 'Competing text instruction must be stripped');
  });

  // 12. Existing API response compatibility (100% backward compatible)
  test('12. toLegacyPostFormat populates all fields expected by CreatePost and canvas', () => {
    const dual = normalizeDualOutput({
      poster_content: {
        eyebrow: 'WE ARE HIRING',
        headline: 'Staff Infrastructure Engineer',
        subheadline: 'Architect resilient multi-region cloud backbones.',
        key_message: 'Empowering engineering autonomy at scale.',
        badges: ['Kubernetes', 'Go', 'AWS', 'Terraform'],
        call_to_action: 'Send Your Resume →'
      },
      linkedin_caption: {
        hook: "We're expanding our core distributed systems engineering squad.",
        body: ['Join our infrastructure team to design zero-downtime platforms.'],
        key_points: [
          'Lead Kubernetes cluster architecture.',
          'Optimize network egress and multi-region failover.',
          'Mentor junior engineers in cloud-native paradigms.'
        ],
        call_to_action: 'Apply via link in post or email talent@infinitetechai.com',
        hashtags: ['#Hiring', '#Kubernetes', '#CloudJobs']
      }
    }, 'Staff Infrastructure Engineer', 'hiring');

    const legacy = toLegacyPostFormat(dual, 'Staff Infrastructure Engineer');

    // Check all legacy contract properties required by frontend
    assert.equal(legacy.headline, 'Staff Infrastructure Engineer');
    assert.equal(legacy.role, 'Staff Infrastructure Engineer');
    assert.equal(legacy.headlinePrefix, 'WE ARE HIRING');
    assert.equal(legacy.tagline, 'Architect resilient multi-region cloud backbones.');
    assert.equal(legacy.cta, 'Send Your Resume →');
    assert.equal(legacy.category, 'hiring');
    assert.equal(legacy.source, 'groq');
    assert.ok(Array.isArray(legacy.techStack));
    assert.equal(legacy.techStack.length, 4);
    assert.ok(Array.isArray(legacy.requirements));
    assert.equal(legacy.requirements.length, 3);
    assert.ok(Array.isArray(legacy.keyPoints));
    assert.ok(legacy.caption.length > 50);

    // Check new structured objects are also embedded
    assert.ok(legacy.poster_content);
    assert.ok(legacy.linkedin_caption);
    assert.ok(legacy.generation_metadata);
    assert.ok(legacy.dual_output);
  });

  // 13. Groq API errors and timeouts handled safely
  test('13. extractAndParseJson returns null on invalid or empty responses', () => {
    assert.equal(groqService.extractAndParseJson(''), null);
    assert.equal(groqService.extractAndParseJson('Internal Server Error 500'), null);
    assert.equal(groqService.extractAndParseJson(null), null);
  });
});
