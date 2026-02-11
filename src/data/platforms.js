// Static data: companies, templates, platform configs, synonyms

export const companyLists = {
  faang: ['Google', 'Meta', 'Amazon', 'Apple', 'Netflix', 'Microsoft', 'Alphabet'],
  ecommerce: ['Stripe', 'Square', 'BigCommerce', 'Klarna', 'Affirm', 'PayPal', 'Adyen', 'Checkout.com'],
  highgrowth: ['Figma', 'Notion', 'Linear', 'Vercel', 'Supabase', 'Retool', 'Airtable', 'Miro', 'Canva'],
  canadian: ['Wealthsimple', '1Password', 'Clio', 'Hootsuite', 'Cohere', 'Ada', 'Clearco', 'ApplyBoard', 'Dialogue'],
  consulting: ['Thoughtworks', 'Pivotal Labs', 'Slalom', 'Accenture', 'Deloitte Digital', 'McKinsey Digital'],
  ai: ['OpenAI', 'Anthropic', 'Cohere', 'Scale AI', 'Hugging Face', 'Stability AI', 'Midjourney', 'Runway'],
};

export const companyListLabels = {
  faang: 'FAANG+',
  ecommerce: 'E-Commerce / Fintech',
  highgrowth: 'High-Growth Startups',
  canadian: 'Canadian Tech',
  consulting: 'Consulting / Digital',
  ai: 'AI Companies',
};

export const seniorityPrefixes = {
  entry: ['Junior', 'Entry', 'Associate', 'I ', ' I"', 'New Grad'],
  mid: ['Mid', 'II ', ' II"', 'Level 2', 'Intermediate'],
  senior: ['Senior', 'Sr', 'III', 'Lead', 'Level 3'],
  staff: ['Staff', 'IV', 'Level 4', 'Principal'],
  principal: ['Principal', 'Distinguished', 'V ', 'Fellow', 'Architect'],
  director: ['Director', 'VP', 'Vice President', 'Head of', 'Chief', 'CTO', 'CIO', 'CDO'],
};

export const seniorityLabels = {
  entry: 'Entry / Junior',
  mid: 'Mid-Level',
  senior: 'Senior',
  staff: 'Staff',
  principal: 'Principal+',
  director: 'Director+',
};

export const candidateSignals = {
  open_to_work: ['"open to work"', '"looking for"', '"seeking"', '"available for"', '"open to opportunities"', '#opentowork'],
  recent_change: ['"started new position"', '"joined"', '"new role"', '"excited to announce"', '"just started"'],
  speaker: ['"speaker"', '"keynote"', '"conference"', '"presented at"', '"panelist"', '"tech talk"', 'TEDx'],
  content_creator: ['"blog"', '"author"', '"writes about"', '"newsletter"', '"YouTube"', '"podcast"', '"technical writing"'],
  open_source: ['"open source"', '"maintainer"', '"contributor"', '"GitHub"', '"OSS"', '"Apache"', '"CNCF"'],
  layoff: ['"laid off"', '"affected by layoffs"', '"looking for next"', '#opentowork', '"recently departed"', '"exploring opportunities"'],
};

export const signalLabels = {
  open_to_work: 'Open to Work',
  recent_change: 'Recent Job Change',
  speaker: 'Conference Speaker',
  content_creator: 'Content Creator',
  open_source: 'Open Source',
  layoff: 'Affected by Layoffs',
};

export const jobTitleSynonyms = {
  'software engineer': ['software developer', 'programmer', 'full stack developer', 'backend engineer', 'frontend engineer', 'web developer', 'full-stack engineer', 'senior software engineer', 'staff software engineer', 'principal engineer', 'platform engineer'],
  'product manager': ['product owner', 'pm', 'product lead', 'product director', 'technical product manager', 'senior product manager', 'group product manager', 'principal product manager'],
  'data scientist': ['machine learning engineer', 'ml engineer', 'data analyst', 'ai engineer', 'research scientist', 'applied scientist', 'senior data scientist', 'staff data scientist', 'product data scientist'],
  designer: ['ux designer', 'ui designer', 'product designer', 'visual designer', 'interaction designer', 'ux/ui designer', 'senior designer', 'staff designer', 'design lead'],
  devops: ['site reliability engineer', 'sre', 'platform engineer', 'infrastructure engineer', 'cloud engineer', 'devops engineer', 'senior devops engineer', 'staff sre'],
  'engineering manager': ['engineering lead', 'tech lead', 'development manager', 'software engineering manager', 'eng manager', 'director of engineering', 'senior engineering manager', 'vp engineering'],
  'data engineer': ['data platform engineer', 'analytics engineer', 'etl developer', 'big data engineer', 'senior data engineer', 'staff data engineer', 'data infrastructure engineer'],
  'security engineer': ['cybersecurity engineer', 'infosec engineer', 'application security engineer', 'security analyst', 'appsec engineer', 'senior security engineer', 'staff security engineer'],
  'mobile developer': ['ios developer', 'android developer', 'mobile engineer', 'react native developer', 'flutter developer', 'swift developer', 'senior mobile engineer', 'staff mobile engineer'],
  'qa engineer': ['quality assurance engineer', 'test engineer', 'sdet', 'automation engineer', 'quality engineer', 'test automation engineer', 'senior qa engineer'],
  frontend: ['frontend engineer', 'frontend developer', 'ui developer', 'react developer', 'vue developer', 'javascript developer', 'senior frontend engineer'],
  backend: ['backend engineer', 'backend developer', 'server engineer', 'api developer', 'senior backend engineer', 'staff backend engineer'],
  recruiter: ['talent acquisition', 'technical recruiter', 'sourcer', 'recruiting coordinator', 'talent partner', 'senior recruiter'],
};

export const diversityTerms = {
  hbcu: { label: 'HBCU Alumni', terms: ['Howard University', 'Spelman College', 'Morehouse College', 'Hampton University', 'Tuskegee University', 'Florida A&M', 'HBCU'] },
  wit: { label: 'Women in Tech', terms: ['Women Who Code', 'AnitaB.org', 'Grace Hopper', 'Girls Who Code', 'Women in Tech', 'PyLadies'] },
  bipoc: { label: 'BIPOC in Tech', terms: ['/dev/color', 'NSBE', 'SHPE', 'Techqueria', 'Black in Tech', 'ColorStack', 'Code2040'] },
  lgbtq: { label: 'LGBTQ+ in Tech', terms: ['Lesbians Who Tech', 'Out in Tech', 'oSTEM', 'Pride in Tech', 'Queer in Tech'] },
  veterans: { label: 'Veterans', terms: ['VetsinTech', 'Hiring Our Heroes', 'Operation Code', 'Military Veteran'] },
  firstgen: { label: 'First-Gen / Bootcamp', terms: ['bootcamp', 'Flatiron School', 'General Assembly', 'Hack Reactor', 'App Academy', 'career changer'] },
  disability: { label: 'Disability Inclusion', terms: ['Disability:IN', 'Lime Connect', 'Neurodiversity in Tech', 'AbilityNet'] },
  parents: { label: 'Returning Parents', terms: ['Path Forward', 'reacHIRE', 'Mother Coders', 'iRelaunch', 'returnship', 'career reentry'] },
  indigenous: { label: 'Indigenous in Tech', terms: ['AISES', 'Indigenous in Tech', 'NACME', 'American Indian Science', 'First Nations'] },
};

export const emailTemplates = {
  professional: (t) => `Hi [Candidate Name],\n\nI came across your profile and was impressed by your background as a ${t}. I'm reaching out from Shopify — we're building commerce infrastructure that powers millions of businesses worldwide.\n\nWe're currently looking for talented ${t}s to join our team, and your experience caught my attention.\n\nWould you be open to a brief conversation to learn more about what we're working on?\n\nBest regards,\n[Your Name]\nShopify`,
  casual: (t) => `Hey [Candidate Name]!\n\nI stumbled across your profile and had to reach out — your work as a ${t} is really impressive!\n\nWe're hiring at Shopify and I think you'd be a great fit. Any chance you'd be up for a quick chat?\n\nCheers,\n[Your Name]\nShopify`,
  enthusiastic: (t) => `Hi [Candidate Name]!\n\nI just came across your profile and I'm genuinely excited to reach out! Your experience as a ${t} is exactly what we're looking for at Shopify.\n\nI'd love to tell you more about the amazing projects we're working on. Would you be open to a quick call?\n\nBest,\n[Your Name]\nShopify`,
  concise: (t) => `Hi [Candidate Name],\n\nSaw your ${t} experience — impressive background.\n\nShopify is hiring for this role. Interested in chatting?\n\n[Your Name]\nShopify`,
};

export const templates = {
  'software-engineer': { jobTitle: 'Software Engineer', location: 'Toronto', includeKeywords: 'Ruby, Python, Go, React, microservices', excludeKeywords: 'recruiter, HR' },
  'product-manager': { jobTitle: 'Product Manager', location: 'Toronto', includeKeywords: 'SaaS, B2B, e-commerce', excludeKeywords: 'recruiter, sales' },
  designer: { jobTitle: 'Product Designer', location: 'Toronto', includeKeywords: 'Figma, user research, design systems', excludeKeywords: 'graphic design, print' },
  'data-scientist': { jobTitle: 'Data Scientist', location: 'Toronto', includeKeywords: 'Python, SQL, experimentation, A/B testing', excludeKeywords: 'recruiter, intern' },
  'engineering-manager': { jobTitle: 'Engineering Manager', location: 'Toronto', includeKeywords: 'leadership, agile, team', excludeKeywords: 'recruiter, consultant' },
  devops: { jobTitle: 'DevOps Engineer', location: 'Toronto', includeKeywords: 'Kubernetes, AWS, CI/CD', excludeKeywords: 'recruiter, junior' },
  'data-engineer': { jobTitle: 'Data Engineer', location: 'Toronto', includeKeywords: 'SQL, Python, dbt, BigQuery, Airflow', excludeKeywords: 'recruiter, intern' },
};

export const countryCodes = {
  us: 'United States', ca: 'Canada', uk: 'United Kingdom', de: 'Germany',
  fr: 'France', au: 'Australia', in: 'India', sg: 'Singapore', nl: 'Netherlands', ie: 'Ireland',
};

export const platformConfig = {
  linkedin:     { site: 'site:linkedin.com/in/',               name: 'LinkedIn',         icon: '🔗', color: '#0A66C2' },
  github:       { site: 'site:github.com',                     name: 'GitHub',           icon: '🐙', color: '#24292E', native: true },
  stackoverflow:{ site: 'site:stackoverflow.com/users/',        name: 'Stack Overflow',   icon: '📚', color: '#F48024' },
  twitter:      { site: 'site:twitter.com OR site:x.com',      name: 'X / Twitter',      icon: '🐦', color: '#000000' },
  scholar:      { site: 'site:scholar.google.com/citations',   name: 'Google Scholar',   icon: '🎓', color: '#4285F4' },
  dribbble:     { site: 'site:dribbble.com',                   name: 'Dribbble',         icon: '🏀', color: '#EA4C89' },
  behance:      { site: 'site:behance.net',                    name: 'Behance',          icon: '🎨', color: '#1769FF' },
  kaggle:       { site: 'site:kaggle.com',                     name: 'Kaggle',           icon: '📊', color: '#20BEFF' },
  wellfound:    { site: 'site:wellfound.com',                  name: 'Wellfound',        icon: '🚀', color: '#000000' },
  substack:     { site: 'site:substack.com',                   name: 'Substack',         icon: '📝', color: '#FF6719' },
  devto:        { site: 'site:dev.to',                         name: 'Dev.to',           icon: '💻', color: '#0A0A0A' },
  producthunt:  { site: 'site:producthunt.com',                name: 'Product Hunt',     icon: '🔶', color: '#DA552F' },
  bluesky:      { site: 'site:bsky.app',                       name: 'Bluesky',          icon: '🦋', color: '#0085FF' },
};

export const allPlatformKeys = Object.keys(platformConfig);
