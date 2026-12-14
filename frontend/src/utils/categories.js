/**
 * Post Categories & Schemas for PostCraft AI
 * Phase 6.1: Exactly ONE template is active across the system:
 * Services — Fixed Master (Instagram Square 1080 × 1080 px)
 */

export const POST_CATEGORIES = [
  {
    id: 'services',
    label: 'Services & Solutions',
    icon: '🛠️',
    color: '#018A83',
    description: 'Client services, B2B solutions, consulting & enterprise offerings',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'AI Development Services',
      'Web Development Services',
      'Mobile App Development',
      'Enterprise Cloud Migration & Architecture Modernization Consulting',
      'Custom Software Engineering'
    ]
  },
  {
    id: 'hiring',
    label: 'Hiring & Jobs',
    icon: '💼',
    color: '#008080',
    description: 'Job vacancies, role specs, tech stack split & hiring alerts',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Cloud Infrastructure Engineer',
      'Senior DevOps Engineer (AWS & K8s)',
      'Full Stack Developer (React & Node)',
      'AI & Machine Learning Engineer'
    ]
  },
  {
    id: 'product',
    label: 'Products & Launch',
    icon: '🚀',
    color: '#F59E0B',
    description: 'Product showcases, SaaS features & tool releases',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Next-Gen Realtime Voice AI Platform',
      'Enterprise Cloud & Database Automation Suite',
      'SaaS Growth Engine & Conversion Dashboard'
    ]
  },
  {
    id: 'knowledge',
    label: 'Common & Business Insights',
    icon: '💡',
    color: '#8B5CF6',
    description: 'Brand strategy, thought leadership, industry trends & viral knowledge posters',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Why AI-First Teams Ship 10x Faster',
      'Your Website Should Do More Than Look Good',
      'The Shift from Search to Neural Recommendations'
    ]
  },
  {
    id: 'festival',
    label: 'Festivals & Celebrations',
    icon: '🎉',
    color: '#F59E0B',
    description: 'Diwali, New Year, holiday specials, festive sales & milestone greetings',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Happy Diwali: Festival of Lights Celebration',
      'Happy New Year 2027: New Horizons & Growth'
    ]
  },
  {
    id: 'education',
    label: 'Education & Campus',
    icon: '🎓',
    color: '#3B82F6',
    description: 'Internships, bootcamps, academy cohorts & certifications',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Full Stack Web Development Bootcamp',
      'GenAI & Prompt Engineering Fellowship'
    ]
  },
  {
    id: 'career-roadmap',
    label: 'Life of an Engineer',
    icon: '🗺️',
    color: '#8B5CF6',
    description: 'Career progression graphs, 0-10+ yrs milestones & engineer life',
    defaultTemplate: 'services-fixed-1080',
    recommendedTemplates: ['services-fixed-1080'],
    sampleTopics: [
      'Life of a Cloud Engineer (0 to 10+ yrs)',
      'Life of an AI/ML Engineer'
    ]
  }
];

export function getCategoryById(id) {
  return POST_CATEGORIES.find(c => c.id === id) || POST_CATEGORIES[0];
}

/**
 * Auto-detects the best category from an input topic string
 */
export function detectCategoryFromTopic(topic = '') {
  const t = (topic || '').toLowerCase();
  if (/festival|celebrat|diwali|deepavali|pongal|sankranti|eid|ramadan|holi|onam|navratri|dussehra|vinayagar|ganesh|chaturthi|puthandu|ugadi|vishu|bihu|baisakhi|lohri|raksha\s+bandhan|janmashtami|independence\s+day|republic\s+day|women'?s\s+day|teachers?'?\s+day|children'?s\s+day|mother'?s\s+day|father'?s\s+day|earth\s+day|environment\s+day|nowruz|songkran|vesak|obon|christmas|new year|xmas|thanksgiving|easter|hanukkah|holiday/i.test(t)) {
    return 'festival';
  }
  if (/career roadmap|career ladder|progression from|junior developer to|journey from|engineer'?s?\s+journey|life of a/i.test(t)) {
    return 'career-roadmap';
  }
  if (/internship|fellowship|bootcamp|campus|academy|student|cohort/i.test(t)) {
    return 'education';
  }
  if (/hiring|hire|vacancy|vacancies|opening|join our team|we are hiring/i.test(t)) {
    return 'hiring';
  }
  if (/product launch|launch poster|saas|app|platform|launch|showcase/i.test(t)) {
    return 'product';
  }
  if (/^(why|how)\b|\b(hidden\s+cost|shift\s+from|demands|perspective|insights?|thought\s+leadership)\b/i.test(t)) {
    return 'knowledge';
  }
  return 'services';
}
