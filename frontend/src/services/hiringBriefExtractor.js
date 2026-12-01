/**
 * Deterministic Hiring Content Schema, Semantic Validator & Dynamic Skill Synthesizer (Phase 8.2)
 *
 * Guarantees every Hiring poster displays 4–6 relevant, concise KEY SKILLS while:
 * 1. Prioritizing skills explicitly provided by the user (skills_source = 'supplied')
 * 2. When no skills are supplied, generating 4–5 role-relevant suggested skills from
 *    validated Groq suggestions + dynamic role-domain synthesis (skills_source = 'ai-suggested')
 * 3. Strictly preventing experience ("2+ Years"), salary, location, work mode, or employment
 *    type from ever being classified as a skill
 * 4. Marking AI-suggested skills transparently in the editor so users can edit, add, or remove them
 */

const ACRONYM_MAP = {
  'ai/ml': 'AI/ML',
  'ai': 'AI',
  'ml': 'ML',
  'ui/ux': 'UI/UX',
  'ui': 'UI',
  'ux': 'UX',
  'hr': 'HR',
  'qa': 'QA',
  'sql': 'SQL',
  'nosql': 'NoSQL',
  'aws': 'AWS',
  'gcp': 'GCP',
  'ios': 'iOS',
  'devops': 'DevOps',
  'devsecops': 'DevSecOps',
  'mlops': 'MLOps',
  'sre': 'SRE',
  'it': 'IT',
  'api': 'API',
  'rest': 'REST',
  'seo': 'SEO',
  'sem': 'SEM',
  'ppc': 'PPC',
  'b2b': 'B2B',
  'php': 'PHP',
  'cad': 'CAD',
  'autocad': 'AutoCAD',
  'bim': 'BIM',
  'fastapi': 'FastAPI',
  'postgresql': 'PostgreSQL',
  'mysql': 'MySQL',
  'mongodb': 'MongoDB',
  'nodejs': 'Node.js',
  'node.js': 'Node.js',
  'nextjs': 'Next.js',
  'reactjs': 'React.js',
  'javascript': 'JavaScript',
  'typescript': 'TypeScript',
  'graphql': 'GraphQL',
  'pytorch': 'PyTorch',
  'tensorflow': 'TensorFlow',
  'llm': 'LLM',
  'nlp': 'NLP',
  'erp': 'ERP',
  'crm': 'CRM'
};

const PLURAL_ROLE_NOUNS = {
  'developers': 'Developer',
  'engineers': 'Engineer',
  'designers': 'Designer',
  'scientists': 'Scientist',
  'analysts': 'Analyst',
  'architects': 'Architect',
  'managers': 'Manager',
  'executives': 'Executive',
  'specialists': 'Specialist',
  'consultants': 'Consultant',
  'photographers': 'Photographer',
  'videographers': 'Videographer',
  'writers': 'Writer',
  'marketers': 'Marketer',
  'accountants': 'Accountant',
  'interns': 'Intern',
  'testers': 'Tester',
  'leads': 'Lead'
};

const NON_SKILL_WORDS = new Set([
  'remote', 'remote work', 'remote position', 'hybrid', 'on-site', 'onsite', 'wfh', 'work from home',
  'full-time', 'full time', 'part-time', 'part time', 'contract', 'contractual', 'internship', 'freelance',
  'position', 'role', 'opening', 'opportunity', 'job', 'vacancy', 'experience', 'years', 'year', 'yrs', 'yr',
  'fresher', 'freshers', 'entry level', 'entry-level', 'mid level', 'senior level',
  'chennai', 'bengaluru', 'bangalore', 'hyderabad', 'mumbai', 'delhi', 'pune', 'kolkata', 'noida', 'gurgaon',
  'india', 'usa', 'uk', 'remote team', 'salary', 'ctc', 'lpa', 'hiring', 'team', 'company'
]);

/**
 * Dynamic role-family skill suggestions used to enrich/supplement when user did not supply skills.
 * Works alongside live Groq suggestions so both listed and unseen job titles get accurate, concise skills.
 */
const ROLE_SKILL_FAMILIES = [
  {
    pattern: /\b(ai\/ml|ai\s*ml|ai\s*developer|ai\s*engineer|artificial\s*intelligence|machine\s*learning|ml\s*engineer|genai|llm\s*engineer)\b/i,
    skills: ['Python Programming', 'Machine Learning', 'Deep Learning', 'TensorFlow / PyTorch', 'LLM Integration', 'Model Deployment']
  },
  {
    pattern: /\b(python\s*developer|python\s*engineer|django|fastapi)\b/i,
    skills: ['Python Programming', 'Django / FastAPI', 'REST API Development', 'SQL / PostgreSQL', 'Git & Version Control']
  },
  {
    pattern: /\b(data\s*scientist)\b/i,
    skills: ['Python', 'SQL', 'Data Analysis', 'Machine Learning', 'Data Visualization']
  },
  {
    pattern: /\b(data\s*analyst|business\s*analyst|bi\s*analyst|analytics)\b/i,
    skills: ['SQL & Database Querying', 'Excel & Spreadsheets', 'Power BI / Tableau', 'Data Cleaning', 'Statistical Reporting']
  },
  {
    pattern: /\b(data\s*engineer)\b/i,
    skills: ['Python & SQL', 'ETL Pipelines', 'Apache Spark / Airflow', 'Data Warehousing', 'Cloud Data Platforms']
  },
  {
    pattern: /\b(ui\/ux|ui\s*ux|ux\s*designer|ui\s*designer|product\s*designer)\b/i,
    skills: ['Figma', 'Wireframing', 'Prototyping', 'User Research', 'Responsive Design']
  },
  {
    pattern: /\b(graphic\s*designer|visual\s*designer|brand\s*designer)\b/i,
    skills: ['Adobe Photoshop', 'Adobe Illustrator', 'Typography & Layout', 'Brand Identity Design', 'Social Media Creatives']
  },
  {
    pattern: /\b(photographer|photography)\b/i,
    skills: ['Photography Techniques', 'Camera Operation', 'Lighting and Composition', 'Photo Editing', 'Adobe Photoshop / Lightroom']
  },
  {
    pattern: /\b(videographer|video\s*editor|filmmaker|motion\s*designer)\b/i,
    skills: ['Video Shooting & Framing', 'Premiere Pro / DaVinci', 'Color Grading', 'Lighting & Audio Setup', 'Motion Graphics']
  },
  {
    pattern: /\b(civil\s*engineer|structural\s*engineer|construction\s*engineer|site\s*engineer)\b/i,
    skills: ['AutoCAD & Drafting', 'Structural Analysis', 'Site Supervision', 'Quantity Estimation', 'Construction Safety']
  },
  {
    pattern: /\b(mechanical\s*engineer)\b/i,
    skills: ['SolidWorks / AutoCAD', 'Thermodynamics & Design', 'Manufacturing Processes', 'Quality Control', 'FEA / CAD Modeling']
  },
  {
    pattern: /\b(electrical\s*engineer|electronics\s*engineer)\b/i,
    skills: ['Circuit Design', 'PLC & Automation', 'Power Systems', 'Testing & Diagnostics', 'Electrical Safety Standards']
  },
  {
    pattern: /\b(digital\s*marketing|marketing\s*executive|marketing\s*manager|seo\s*specialist|performance\s*marketer|social\s*media\s*manager)\b/i,
    skills: ['SEO & SEM', 'Social Media Marketing', 'Google & Meta Ads', 'Content Strategy', 'Campaign Analytics']
  },
  {
    pattern: /\b(content\s*writer|copywriter|technical\s*writer)\b/i,
    skills: ['SEO Copywriting', 'Editorial Research', 'Brand Storytelling', 'Proofreading & Editing', 'Content Strategy']
  },
  {
    pattern: /\b(frontend|front[\s-]end|react|angular|vue|web\s*developer)\b/i,
    skills: ['HTML, CSS and JavaScript', 'React.js', 'Responsive Web Design', 'REST API Integration', 'Git and Version Control']
  },
  {
    pattern: /\b(backend|back[\s-]end|node\.?js|java\s*developer|golang|php|ruby|\.net)\b/i,
    skills: ['Python / Java / Node.js', 'REST API Development', 'SQL and Database Design', 'Authentication and Security', 'Git and Deployment']
  },
  {
    pattern: /\b(full[\s-]?stack|software\s*developer|software\s*engineer)\b/i,
    skills: ['Frontend & Backend Dev', 'REST API Development', 'Database Design (SQL)', 'Testing & Debugging', 'Git & Agile Delivery']
  },
  {
    pattern: /\b(mobile|android|ios|flutter|react\s*native)\b/i,
    skills: ['Mobile App Architecture', 'Flutter / React Native', 'REST API Integration', 'UI/UX Implementation', 'App Store Deployment']
  },
  {
    pattern: /\b(cloud|devops|sre|site\s*reliability|kubernetes|aws|azure)\b/i,
    skills: ['AWS / Azure Cloud', 'Docker & Kubernetes', 'CI/CD Pipelines', 'Infrastructure as Code', 'Monitoring & Security']
  },
  {
    pattern: /\b(cyber\s*security|security\s*engineer|soc\s*analyst|penetration|infosec)\b/i,
    skills: ['Threat Monitoring', 'Vulnerability Assessment', 'Network Security', 'Incident Response', 'SIEM & Compliance']
  },
  {
    pattern: /\b(qa|quality\s*assurance|test\s*engineer|automation\s*tester|sdet)\b/i,
    skills: ['Manual & Automated Testing', 'Selenium / Playwright', 'API Testing (Postman)', 'Bug Tracking & Reporting', 'Test Plan Design']
  },
  {
    pattern: /\b(hr|human\s*resources|recruiter|talent\s*acquisition)\b/i,
    skills: ['Talent Sourcing', 'Candidate Screening', 'Interview Coordination', 'Employee Onboarding', 'HR Operations & Compliance']
  },
  {
    pattern: /\b(sales|business\s*development|account\s*executive|bdm|bde)\b/i,
    skills: ['Lead Generation', 'Client Relationship Mgmt', 'Sales Pitch & Demos', 'Negotiation & Closing', 'CRM Pipeline Tracking']
  },
  {
    pattern: /\b(accountant|finance|financial\s*analyst|chartered\s*accountant|bookkeeper)\b/i,
    skills: ['Financial Reporting', 'Accounting & Reconciliation', 'Tax & GST Compliance', 'Budgeting & Forecasting', 'Tally / Excel Modeling']
  },
  {
    pattern: /\b(product\s*manager|product\s*owner)\b/i,
    skills: ['Product Roadmapping', 'User Discovery & Specs', 'Agile Sprint Planning', 'Stakeholder Alignment', 'Metrics & KPI Analysis']
  },
  {
    pattern: /\b(project\s*manager|scrum\s*master)\b/i,
    skills: ['Project Planning', 'Agile / Scrum Delivery', 'Risk Management', 'Resource Coordination', 'Client Communication']
  },
  {
    pattern: /\b(customer\s*support|customer\s*success|support\s*executive)\b/i,
    skills: ['Client Issue Resolution', 'CRM & Ticketing Tools', 'Clear Communication', 'Product Troubleshooting', 'SLA & Retention Focus']
  },
  {
    pattern: /\b(architect|interior\s*designer)\b/i,
    skills: ['Architectural Drafting', 'AutoCAD / Revit / 3D', 'Space Planning', 'Building Codes & Specs', 'Site Coordination']
  },
  {
    pattern: /\b(teacher|trainer|instructor|educator|professor|faculty|mentor)\b/i,
    skills: ['Curriculum Delivery', 'Lesson Planning', 'Student Mentoring', 'Assessment Design', 'Interactive Communication']
  },
  {
    pattern: /\b(nurse|doctor|pharmacist|clinical|medical|healthcare)\b/i,
    skills: ['Patient Care & Safety', 'Clinical Documentation', 'Diagnostic Support', 'Medical Compliance', 'Team Collaboration']
  },
  {
    pattern: /\b(operations|supply\s*chain|logistics|warehouse|procurement)\b/i,
    skills: ['Process Optimization', 'Inventory Management', 'Vendor Coordination', 'Scheduling & Dispatch', 'Quality & Cost Control']
  }
];

export function formatRoleCasing(raw = '') {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';

  return clean
    .split(' ')
    .map(token => {
      const lower = token.toLowerCase();
      if (ACRONYM_MAP[lower]) return ACRONYM_MAP[lower];
      if (token.includes('/')) {
        return token
          .split('/')
          .map(part => ACRONYM_MAP[part.toLowerCase()] || (part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()))
          .join('/');
      }
      if (/^[A-Z0-9&+.-]+$/.test(token) && token.length <= 4) return token;
      return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
    })
    .join(' ');
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strict Semantic Validator: rejects experience durations, numbers/years, locations,
 * work modes, employment types, salary expressions, and vague filler from skills.
 */
export function isValidSkillTerm(term = '') {
  const clean = String(term || '').trim();
  if (!clean || clean.length < 2 || clean.length > 36) return false;
  const lower = clean.toLowerCase();

  // Reject ANY experience / duration / year / month pattern
  if (/\b\d+\s*(?:\+|-\s*\d+|to\s*\d+)?\s*(?:years?|yrs?|months?|mos?)\b/i.test(lower)) return false;
  if (/^\d+\s*[\+\-–]?\s*\d*$/.test(lower)) return false;
  if (/\b(years?|yrs?|months?)\b/i.test(lower)) return false;
  if (/\b(experience|experienced|exp|fresher|freshers|entry[\s-]?level|senior[\s-]?level)\b/i.test(lower)) return false;

  // Reject work modes, employment types, salaries, cities, and filler words
  if (NON_SKILL_WORDS.has(lower)) return false;
  if (/\b(remote|hybrid|on-?site|full[\s-]?time|part[\s-]?time|contract|salary|ctc|lpa|lakhs?|deadline|apply)\b/i.test(lower)) return false;
  if (/[₹$€£]/.test(lower)) return false;

  return true;
}

/**
 * Extracts a clean, singular, properly cased Job Title (e.g. "AI developers" -> "AI Developer").
 */
export function extractCleanJobTitle(rawBrief = '', groqData = {}) {
  let candidate = String(groqData?.role || groqData?.roleTitle || groqData?.job_title || '').trim();

  candidate = candidate
    .replace(/^(we\s+are\s+hiring|we'?re\s+hiring|hiring|looking\s+for|seeking|wanted|join\s+us\s+as|open\s+role\s*:?)\s+/i, '')
    .replace(/^(an?|the)\s+/i, '')
    .replace(/^(remote|hybrid|on-?site|full-?time|part-?time|contract)\s+/i, '')
    .replace(/\s+(position|role|opening|opportunity|vacancy|job|candidate)$/i, '')
    .trim();

  if (!candidate || candidate.length > 48) {
    let fromBrief = String(rawBrief || '')
      .replace(/^(we\s+are\s+hiring|we'?re\s+hiring|hiring|looking\s+for|seeking|wanted)\s+/i, '')
      .replace(/^(an?|the)\s+/i, '')
      .split(/\b(with|in|at|for|who|required|skills|experience|remote|hybrid|on-?site|salary|ctc|full[\s-]?time|part[\s-]?time)\b|[.,;:\n]/i)[0]
      .replace(/\s+(position|role|opening|opportunity|vacancy|job)$/i, '')
      .trim();
    if (fromBrief) candidate = fromBrief;
  }

  const words = (candidate || 'Open Position').split(/\s+/);
  if (words.length > 0) {
    const lastLower = words[words.length - 1].toLowerCase();
    if (PLURAL_ROLE_NOUNS[lastLower]) {
      words[words.length - 1] = PLURAL_ROLE_NOUNS[lastLower];
    }
  }

  return formatRoleCasing(words.join(' '));
}

/**
 * Extracts ONLY skills explicitly supplied by the user in rawBrief.
 */
function extractExplicitUserSkills(rawBrief = '', jobTitle = '') {
  const brief = String(rawBrief || '');
  const roleLower = String(jobTitle || '').toLowerCase();
  const skills = [];
  const seen = new Set();

  const addSkill = (rawSkill) => {
    const cleaned = String(rawSkill || '')
      .replace(/^(required\s+skills?|skills?\s+required|skills?|tech\s*stack|experience\s+in|proficient\s+in|knowledge\s+of)\s*:?\s*/i, '')
      .replace(/\s+(skills?|experience|expertise|proficiency)$/i, '')
      .replace(/^[•\-–—\s]+|[.,;:\s]+$/g, '')
      .trim();

    if (!isValidSkillTerm(cleaned)) return;
    if (cleaned.toLowerCase() === roleLower) return;

    const formatted = formatRoleCasing(cleaned);
    const key = formatted.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      skills.push(formatted);
    }
  };

  // 1. Explicit "Skills: Python, FastAPI, PostgreSQL" or "Required skills: ..."
  const reqSkillsMatch = brief.match(/(?:required\s+skills?|skills?\s+required|skills?|tech\s*stack)\s*:\s*([^.\n]+)/i);
  if (reqSkillsMatch && reqSkillsMatch[1]) {
    reqSkillsMatch[1]
      .split(/,|;|\band\b|\&/i)
      .forEach(part => addSkill(part));
  }

  // 2. Explicit "with Python, SQL, machine learning and 3 years experience" / "with Figma experience"
  const withClauseMatch = brief.match(/\bwith\s+([^.\n]+?)(?:\s+(?:skills?|experience|expertise)\b|[.\n]|$)/i);
  if (withClauseMatch && withClauseMatch[1]) {
    const clause = withClauseMatch[1]
      .replace(/\b(?:and\s+)?(?:at\s+least\s+)?\d+\s*(?:\+|-\s*\d+|to\s*\d+)?\s*(?:years?|yrs?|months?)(?:\s+of)?(?:\s+experience)?\b/gi, '')
      .trim();

    if (clause) {
      clause
        .split(/,|;|\band\b|\&/i)
        .forEach(part => addSkill(part));
    }
  }

  return skills.slice(0, 6);
}

/**
 * Generates 4–5 concise, role-relevant suggested skills dynamically from:
 * 1. Validated Groq-returned skills (strictly filtered through isValidSkillTerm)
 * 2. Comprehensive role-family skill synthesizer covering Tech, Creative, Engineering,
 *    Marketing, HR, Finance, Healthcare, Education, Operations, and unseen job titles.
 */
export function generateSuggestedSkillsForRole(jobTitle = '', rawBrief = '', groqData = {}) {
  const combinedQuery = `${jobTitle} ${rawBrief}`.trim();
  const roleLower = String(jobTitle || '').toLowerCase();
  const result = [];
  const seen = new Set();

  const pushUnique = (sk) => {
    const cleaned = String(sk || '')
      .replace(/^[•\-–—\s]+|[.,;:\s]+$/g, '')
      .trim();
    if (!isValidSkillTerm(cleaned)) return;
    // Skip bare role-title echo like "AI Developer" or "Civil Engineer"
    if (cleaned.toLowerCase() === roleLower) return;
    // Skip overly generic 1-word echoes if exact substring of role title (e.g. "Photography" for "Photographer" when richer skills exist)
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  };

  // 1. Prioritize validated Groq-generated skills first for genuine role-specific dynamism
  const groqSkills = Array.isArray(groqData?.required_skills)
    ? groqData.required_skills
    : (Array.isArray(groqData?.techStack) ? groqData.techStack : []);

  for (const sk of groqSkills) {
    if (result.length >= 5) break;
    if (typeof sk === 'string') pushUnique(formatRoleCasing(sk));
  }

  // 2. Supplement from role-family curated skills only if Groq returned < 4 valid skills (or was offline)
  if (result.length < 4) {
    for (const fam of ROLE_SKILL_FAMILIES) {
      if (fam.pattern.test(combinedQuery)) {
        for (const sk of fam.skills) {
          if (result.length >= 5) break;
          pushUnique(sk);
        }
        break;
      }
    }
  }

  // 3. Universal professional fallback if an unseen role had empty Groq techStack
  if (result.length < 4) {
    const coreDomain = jobTitle.replace(/\b(senior|junior|lead|executive|specialist|associate|intern|manager)\b/gi, '').trim();
    const dynamicFallback = [
      coreDomain ? `${coreDomain} Expertise` : 'Domain Expertise',
      'Problem Solving & Analysis',
      'Project Planning & Execution',
      'Team Collaboration',
      'Client Communication'
    ];
    for (const f of dynamicFallback) {
      if (result.length >= 5) break;
      pushUnique(f);
    }
  }

  return result.slice(0, 5);
}

function extractSuppliedExperience(rawBrief = '') {
  const brief = String(rawBrief || '');
  const spanMatch = brief.match(/\b(\d+\s*(?:-|to)\s*\d+|\d+\+?)\s*(?:years?|yrs?)(?:\s+of)?(?:\s+experience)?\b/i);
  if (spanMatch) {
    const num = spanMatch[1].replace(/\s+/g, ' ').trim();
    return `${num} Years`;
  }
  if (/\b(fresher|freshers|entry[\s-]level)\b/i.test(brief)) {
    return 'Freshers / Entry Level';
  }
  return '';
}

function extractSuppliedLocation(rawBrief = '', groqData = {}) {
  const brief = String(rawBrief || '');
  const locLabel = brief.match(/\blocation\s*:\s*([a-zA-Z][a-zA-Z\s,-]+?)(?:[.\n]|$)/i);
  if (locLabel && locLabel[1]) {
    const val = locLabel[1].replace(/\b(remote|hybrid|on-?site|full[\s-]?time|part[\s-]?time)\b/gi, '').replace(/^[,\s-]+|[,\s-]+$/g, '').trim();
    if (val) return formatRoleCasing(val);
  }
  const inCity = brief.match(/\b(?:in|based\s+in|located\s+in)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)\b/);
  const nonLocations = new Set(['python', 'java', 'figma', 'sql', 'react', 'aws', 'cloud', 'ai', 'ml', 'fastapi', 'postgresql', 'node', 'docker', 'remote', 'hybrid', 'photography']);
  if (inCity && inCity[1] && !nonLocations.has(inCity[1].toLowerCase())) {
    return inCity[1].trim();
  }
  const gLoc = String(groqData?.location || '').trim();
  if (gLoc && !/^(remote|hybrid|on-?site)$/i.test(gLoc) && new RegExp(`(^|[^a-z0-9])${escapeRegex(gLoc.toLowerCase())}($|[^a-z0-9])`, 'i').test(brief.toLowerCase())) {
    return gLoc;
  }
  return '';
}

function extractSuppliedWorkMode(rawBrief = '') {
  const brief = String(rawBrief || '');
  if (/\bremote\b/i.test(brief)) return 'Remote';
  if (/\bhybrid\b/i.test(brief)) return 'Hybrid';
  if (/\bon-?site\b|\bonsite\b/i.test(brief)) return 'On-Site';
  return '';
}

function extractSuppliedEmploymentType(rawBrief = '') {
  const brief = String(rawBrief || '');
  if (/\bfull[\s-]?time\b/i.test(brief)) return 'Full-Time';
  if (/\bpart[\s-]?time\b/i.test(brief)) return 'Part-Time';
  if (/\bcontract(?:ual)?\b/i.test(brief)) return 'Contract';
  if (/\bintern(?:ship)?\b/i.test(brief)) return 'Internship';
  if (/\bfreelance\b/i.test(brief)) return 'Freelance';
  return '';
}

function extractSuppliedSalary(rawBrief = '') {
  const brief = String(rawBrief || '');
  const salMatch = brief.match(/(?:salary|ctc|package|compensation|pay)\s*:?\s*([₹$€£]?\s*\d[\d.,\s-]*(?:k|lpa|lakhs?|\/yr|\/month|per\s+month|per\s+annum)?)/i);
  if (salMatch && salMatch[1]) return salMatch[1].trim();
  const currencyMatch = brief.match(/([₹$€£]\s*\d[\d.,\s-]*(?:k|lpa|lakhs?)?|\d+\s*(?:-|to)\s*\d+\s*lpa)/i);
  if (currencyMatch && currencyMatch[1]) return currencyMatch[1].trim();
  return '';
}

function extractSuppliedList(rawBrief = '', labelRegex) {
  const m = String(rawBrief || '').match(labelRegex);
  if (!m || !m[1]) return [];
  return m[1]
    .split(/;|•|\n|,(?=\s+[A-Z])/)
    .map(s => s.replace(/^[•\-–—\s]+|[.\s]+$/g, '').trim())
    .filter(s => s.length >= 4 && s.length <= 100)
    .slice(0, 3);
}

function extractSuppliedDeadline(rawBrief = '') {
  const m = String(rawBrief || '').match(/(?:deadline|apply\s+by|last\s+date)\s*:?\s*([a-zA-Z0-9,\s/-]{4,28})/i);
  return m && m[1] ? m[1].trim().replace(/[.\s]+$/, '') : '';
}

function resolveHiringCta(rawBrief = '', groqData = {}) {
  const briefLower = String(rawBrief || '').toLowerCase();
  if (/resume|cv/.test(briefLower)) return 'SEND YOUR RESUME';
  const gCta = String(groqData?.cta || '').trim();
  if (gCta && gCta.length <= 28 && !/@|http|www\.|deadline/i.test(gCta)) {
    return gCta.toUpperCase();
  }
  return 'APPLY NOW';
}

/**
 * Main Phase 8.2 Hiring Extractor:
 * - Always resolves a relevant KEY SKILLS list (user-supplied first; otherwise 4–5 dynamic role-suggested skills)
 * - Tracks `skills_source` ('supplied' | 'ai-suggested') transparently
 * - Strictly blocks experience/salary/location/work mode from ever entering skills
 */
export function extractVerifiedHiringFacts(rawBrief = '', groqData = {}) {
  const job_title = extractCleanJobTitle(rawBrief, groqData);
  const experience = extractSuppliedExperience(rawBrief);
  const location = extractSuppliedLocation(rawBrief, groqData);
  const work_mode = extractSuppliedWorkMode(rawBrief);
  const employment_type = extractSuppliedEmploymentType(rawBrief);
  const salary = extractSuppliedSalary(rawBrief);
  const responsibilities = extractSuppliedList(rawBrief, /(?:responsibilities|role\s+duties|you\s+will)\s*:\s*([^.\n]+(?:\.[^.\n]+)?)/i);
  const qualifications = extractSuppliedList(rawBrief, /(?:qualifications?|education|degree)\s*:\s*([^.\n]+)/i);
  const benefits = extractSuppliedList(rawBrief, /(?:benefits?|perks?)\s*:\s*([^.\n]+)/i);
  const application_deadline = extractSuppliedDeadline(rawBrief);
  const cta = resolveHiringCta(rawBrief, groqData);

  // Skill Set Priority: 1. Explicitly supplied by user -> 2. Role-relevant AI/dynamic suggestions (4–5 skills)
  const suppliedSkills = extractExplicitUserSkills(rawBrief, job_title);
  let required_skills = [];
  let skills_source = 'supplied';

  if (suppliedSkills.length > 0) {
    required_skills = [...suppliedSkills];
    skills_source = 'supplied';
    if (required_skills.length < 4) {
      const suggested = generateSuggestedSkillsForRole(job_title, rawBrief, groqData);
      for (const sk of suggested) {
        if (!required_skills.some(s => s.toLowerCase() === sk.toLowerCase())) {
          required_skills.push(sk);
          if (required_skills.length >= 5) break;
        }
      }
    }
  } else {
    required_skills = generateSuggestedSkillsForRole(job_title, rawBrief, groqData);
    skills_source = 'ai-suggested';
  }

  const recruitment_headline = String(groqData?.headline || `Join Our Team as a ${job_title}`).trim();
  let introduction = String(groqData?.description || groqData?.tagline || '').trim();
  if (!introduction) {
    introduction = `We are seeking a talented ${job_title} to join our growing team.`;
  }

  // Application Instructions (strictly verified HR email from Brand Settings — never invented by Groq)
  const defaultHrEmail = String(groqData?.brand?.hrEmail || 'hr@infinitetechai.com').trim();
  const hr_email = groqData?.hr_email !== undefined
    ? String(groqData.hr_email).trim()
    : defaultHrEmail;
  const apply_heading = groqData?.apply_heading !== undefined
    ? String(groqData.apply_heading).trim().toUpperCase()
    : 'HOW TO APPLY';
  const apply_prompt = groqData?.apply_prompt !== undefined
    ? String(groqData.apply_prompt).trim()
    : 'Interested candidates can share their updated CV/resume with us.';
  const apply_subject_note = groqData?.apply_subject_note !== undefined
    ? String(groqData.apply_subject_note).trim()
    : `Send your CV to ${hr_email || defaultHrEmail} to apply.`;

  return {
    // Canonical Phase 8.2 Hiring Schema
    job_title,
    recruitment_headline,
    introduction,
    required_skills,
    skills_source,
    skills_are_suggested: skills_source === 'ai-suggested',
    experience,
    employment_type,
    location,
    work_mode,
    responsibilities,
    qualifications,
    benefits,
    application_deadline,
    salary,
    cta,
    apply_heading,
    apply_prompt,
    hr_email,
    apply_subject_note,

    // Synchronized Editor & Renderer Aliases
    role: job_title,
    roleTitle: job_title,
    headline: job_title,
    description: introduction,
    techStack: required_skills,
    jobType: employment_type,
    workMode: work_mode,
    fresherSalary: '',
    requirements: [...responsibilities, ...qualifications].slice(0, 3),
    keyPoints: []
  };
}
