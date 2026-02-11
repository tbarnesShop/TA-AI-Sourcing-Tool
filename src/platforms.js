// platforms.js — Static data: company lists, templates, platform configs, synonyms

export const companyLists = {
    'faang': ['Google', 'Meta', 'Amazon', 'Apple', 'Netflix', 'Microsoft', 'Alphabet'],
    'ecommerce': ['Stripe', 'Square', 'BigCommerce', 'Klarna', 'Affirm', 'PayPal', 'Adyen', 'Checkout.com'],
    'highgrowth': ['Figma', 'Notion', 'Linear', 'Vercel', 'Supabase', 'Retool', 'Airtable', 'Miro', 'Canva'],
    'canadian': ['Wealthsimple', '1Password', 'Clio', 'Hootsuite', 'Cohere', 'Ada', 'Clearco', 'ApplyBoard', 'Dialogue'],
    'consulting': ['Thoughtworks', 'Pivotal Labs', 'Slalom', 'Accenture', 'Deloitte Digital', 'McKinsey Digital'],
    'ai': ['OpenAI', 'Anthropic', 'Cohere', 'Scale AI', 'Hugging Face', 'Stability AI', 'Midjourney', 'Runway']
};

export const seniorityPrefixes = {
    'entry': ['Junior', 'Entry', 'Associate', 'I ', ' I"', 'New Grad'],
    'mid': ['Mid', 'II ', ' II"', 'Level 2', 'Intermediate'],
    'senior': ['Senior', 'Sr', 'III', 'Lead', 'Level 3'],
    'staff': ['Staff', 'IV', 'Level 4', 'Principal'],
    'principal': ['Principal', 'Distinguished', 'V ', 'Fellow', 'Architect'],
    'director': ['Director', 'VP', 'Vice President', 'Head of', 'Chief', 'CTO', 'CIO', 'CDO']
};

export const candidateSignals = {
    'open_to_work': ['"open to work"', '"looking for"', '"seeking"', '"available for"', '"open to opportunities"', '#opentowork'],
    'recent_change': ['"started new position"', '"joined"', '"new role"', '"excited to announce"', '"just started"'],
    'speaker': ['"speaker"', '"keynote"', '"conference"', '"presented at"', '"panelist"', '"tech talk"', 'TEDx'],
    'content_creator': ['"blog"', '"author"', '"writes about"', '"newsletter"', '"YouTube"', '"podcast"', '"technical writing"'],
    'open_source': ['"open source"', '"maintainer"', '"contributor"', '"GitHub"', '"OSS"', '"Apache"', '"CNCF"'],
    'layoff': ['"laid off"', '"affected by layoffs"', '"looking for next"', '#opentowork', '"recently departed"', '"exploring opportunities"']
};

export const jobTitleSynonyms = {
    'software engineer': ['software developer', 'programmer', 'full stack developer', 'backend engineer', 'frontend engineer', 'web developer', 'full-stack engineer', 'senior software engineer', 'staff software engineer', 'principal engineer', 'platform engineer'],
    'product manager': ['product owner', 'pm', 'product lead', 'product director', 'technical product manager', 'senior product manager', 'group product manager', 'principal product manager'],
    'data scientist': ['machine learning engineer', 'ml engineer', 'data analyst', 'ai engineer', 'research scientist', 'applied scientist', 'senior data scientist', 'staff data scientist', 'product data scientist'],
    'designer': ['ux designer', 'ui designer', 'product designer', 'visual designer', 'interaction designer', 'ux/ui designer', 'senior designer', 'staff designer', 'design lead'],
    'devops': ['site reliability engineer', 'sre', 'platform engineer', 'infrastructure engineer', 'cloud engineer', 'devops engineer', 'senior devops engineer', 'staff sre'],
    'engineering manager': ['engineering lead', 'tech lead', 'development manager', 'software engineering manager', 'eng manager', 'director of engineering', 'senior engineering manager', 'vp engineering'],
    'data engineer': ['data platform engineer', 'analytics engineer', 'etl developer', 'big data engineer', 'senior data engineer', 'staff data engineer', 'data infrastructure engineer'],
    'security engineer': ['cybersecurity engineer', 'infosec engineer', 'application security engineer', 'security analyst', 'appsec engineer', 'senior security engineer', 'staff security engineer'],
    'mobile developer': ['ios developer', 'android developer', 'mobile engineer', 'react native developer', 'flutter developer', 'swift developer', 'senior mobile engineer', 'staff mobile engineer'],
    'qa engineer': ['quality assurance engineer', 'test engineer', 'sdet', 'automation engineer', 'quality engineer', 'test automation engineer', 'senior qa engineer'],
    'frontend': ['frontend engineer', 'frontend developer', 'ui developer', 'react developer', 'vue developer', 'javascript developer', 'senior frontend engineer'],
    'backend': ['backend engineer', 'backend developer', 'server engineer', 'api developer', 'senior backend engineer', 'staff backend engineer'],
    'recruiter': ['talent acquisition', 'technical recruiter', 'sourcer', 'recruiting coordinator', 'talent partner', 'senior recruiter'],
    'product analyst': ['business analyst', 'data analyst', 'analytics manager', 'senior product analyst', 'insights analyst'],
    'technical writer': ['documentation engineer', 'content developer', 'docs writer', 'senior technical writer']
};

export const diversityTerms = {
    'hbcu': ['Howard University', 'Spelman College', 'Morehouse College', 'Hampton University', 'Tuskegee University', 'Florida A&M', 'HBCU'],
    'wit': ['Women Who Code', 'AnitaB.org', 'Grace Hopper', 'Girls Who Code', 'Women in Tech', 'PyLadies'],
    'bipoc': ['/dev/color', 'NSBE', 'SHPE', 'Techqueria', 'Black in Tech', 'ColorStack', 'Code2040'],
    'lgbtq': ['Lesbians Who Tech', 'Out in Tech', 'oSTEM', 'Pride in Tech', 'Queer in Tech'],
    'veterans': ['VetsinTech', 'Hiring Our Heroes', 'Operation Code', 'Military Veteran'],
    'firstgen': ['bootcamp', 'Flatiron School', 'General Assembly', 'Hack Reactor', 'App Academy', 'career changer'],
    'disability': ['Disability:IN', 'Lime Connect', 'Neurodiversity in Tech', 'AbilityNet', 'autism at work', 'disability inclusion'],
    'parents': ['Path Forward', 'reacHIRE', 'Mother Coders', 'iRelaunch', 'returnship', 'career reentry'],
    'immigrants': ['TRIEC', 'Upwardly Global', 'NPower', 'skilled immigrant', 'newcomer', 'refugee professional'],
    'indigenous': ['AISES', 'Indigenous in Tech', 'NACME', 'American Indian Science', 'First Nations', 'Indigenous tech']
};

export const emailTemplates = {
    professional: (jobTitle) => `Hi [Candidate Name],

I came across your profile and was impressed by your background as a ${jobTitle}. I'm reaching out from Shopify — we're building commerce infrastructure that powers millions of businesses worldwide.

We're currently looking for talented ${jobTitle}s to join our team, and your experience caught my attention.

Would you be open to a brief conversation to learn more about what we're working on?

Best regards,
[Your Name]
Shopify`,
    casual: (jobTitle) => `Hey [Candidate Name]!

I stumbled across your profile and had to reach out — your work as a ${jobTitle} is really impressive!

We're hiring at Shopify and I think you'd be a great fit. Any chance you'd be up for a quick chat?

Cheers,
[Your Name]
Shopify`,
    enthusiastic: (jobTitle) => `Hi [Candidate Name]!

I just came across your profile and I'm genuinely excited to reach out! Your experience as a ${jobTitle} is exactly what we're looking for at Shopify.

I'd love to tell you more about the amazing projects we're working on. Would you be open to a quick call?

Best,
[Your Name]
Shopify`,
    concise: (jobTitle) => `Hi [Candidate Name],

Saw your ${jobTitle} experience — impressive background.

Shopify is hiring for this role. Interested in chatting?

[Your Name]
Shopify`
};

export const templates = {
    'software-engineer': {
        jobTitle: 'Software Engineer',
        location: 'Toronto',
        includeKeywords: 'Ruby, Python, Go, React, microservices',
        excludeKeywords: 'recruiter, HR',
        customQuery: 'site:linkedin.com/in/ ("Software Engineer" OR "Senior Software Engineer" OR "Staff Software Engineer" OR "Backend Engineer" OR "Full Stack Engineer" OR "Platform Engineer") AND (Ruby OR Python OR Go OR Java OR "Ruby on Rails" OR React) AND ("system design" OR "microservices" OR "distributed systems" OR "scalable systems" OR architecture) AND (SaaS OR "e-commerce" OR fintech OR "tech company") AND ("cross-functional" OR "product development" OR mentorship OR "technical leadership")'
    },
    'product-manager': { jobTitle: 'Product Manager', location: 'Toronto', includeKeywords: 'SaaS, B2B, e-commerce', excludeKeywords: 'recruiter, sales' },
    'designer': { jobTitle: 'Product Designer', location: 'Toronto', includeKeywords: 'Figma, user research, design systems', excludeKeywords: 'graphic design, print' },
    'data-scientist': {
        jobTitle: 'Data Scientist',
        location: 'Toronto',
        includeKeywords: 'Python, SQL, experimentation, A/B testing, product analytics',
        excludeKeywords: 'recruiter, intern',
        customQuery: 'site:linkedin.com/in/ ("Data Scientist" OR "Product Data Scientist" OR "Senior Data Scientist" OR "Staff Data Scientist" OR "Product Analytics") AND (Python OR SQL) AND (experimentation OR "A/B testing" OR "product analytics" OR "metrics" OR "KPI") AND ("data storytelling" OR "stakeholder" OR "business impact" OR "product development") AND (e-commerce OR SaaS OR "tech company" OR fintech OR marketplace)'
    },
    'engineering-manager': { jobTitle: 'Engineering Manager', location: 'Toronto', includeKeywords: 'leadership, agile, team', excludeKeywords: 'recruiter, consultant' },
    'devops': { jobTitle: 'DevOps Engineer', location: 'Toronto', includeKeywords: 'Kubernetes, AWS, CI/CD', excludeKeywords: 'recruiter, junior' },
    'data-engineer': {
        jobTitle: 'Data Engineer',
        location: 'Toronto',
        includeKeywords: 'SQL, Python, dbt, BigQuery, Snowflake, Airflow',
        excludeKeywords: 'recruiter, intern',
        customQuery: 'site:linkedin.com/in/ ("Data Engineer" OR "Analytics Engineer" OR "Analytical Engineer" OR "BI Engineer" OR "Data Platform Engineer") AND (SQL AND Python) AND (dbt OR "data modeling" OR "dimensional modeling" OR "data transformation") AND (BigQuery OR Snowflake OR Redshift OR "data warehouse") AND (Airflow OR Composer OR "data pipeline" OR orchestration) AND ("data architecture" OR "Star Schema" OR Kimball OR "data quality" OR governance)'
    }
};

export const countryCodes = { 'us': 'United States', 'ca': 'Canada', 'uk': 'United Kingdom', 'de': 'Germany', 'fr': 'France', 'au': 'Australia', 'in': 'India', 'sg': 'Singapore', 'nl': 'Netherlands', 'ie': 'Ireland' };

export const platformSites = {
    'linkedin': 'site:linkedin.com/in/',
    'github': 'site:github.com',
    'stackoverflow': 'site:stackoverflow.com/users/',
    'twitter': 'site:twitter.com OR site:x.com',
    'scholar': 'site:scholar.google.com/citations',
    'dribbble': 'site:dribbble.com',
    'behance': 'site:behance.net',
    'kaggle': 'site:kaggle.com',
    'wellfound': 'site:wellfound.com',
    'substack': 'site:substack.com',
    'devto': 'site:dev.to',
    'producthunt': 'site:producthunt.com',
    'polywork': 'site:polywork.com',
    'bluesky': 'site:bsky.app',
    'quora': 'site:quora.com',
    'speakerdeck': 'site:speakerdeck.com'
};

export const platformNames = {
    'linkedin': 'LinkedIn',
    'github': 'GitHub',
    'stackoverflow': 'Stack Overflow',
    'twitter': 'X / Twitter',
    'scholar': 'Google Scholar',
    'dribbble': 'Dribbble',
    'behance': 'Behance',
    'kaggle': 'Kaggle',
    'wellfound': 'Wellfound',
    'substack': 'Substack',
    'devto': 'Dev.to',
    'producthunt': 'Product Hunt',
    'polywork': 'Polywork',
    'bluesky': 'Bluesky',
    'quora': 'Quora',
    'speakerdeck': 'Speaker Deck'
};

export const allPlatformKeys = ['linkedin', 'github', 'stackoverflow', 'twitter', 'scholar', 'dribbble', 'behance', 'kaggle', 'wellfound', 'substack', 'devto', 'producthunt', 'polywork', 'bluesky', 'quora', 'speakerdeck'];

export const platformTitles = {
    'linkedin': 'Search LinkedIn Profiles',
    'github': 'Search GitHub Developers',
    'stackoverflow': 'Search Stack Overflow Users',
    'twitter': 'Search X / Twitter Profiles',
    'scholar': 'Search Google Scholar Authors',
    'dribbble': 'Search Dribbble Designers',
    'behance': 'Search Behance Creatives',
    'kaggle': 'Search Kaggle Data Scientists',
    'wellfound': 'Search Wellfound (AngelList) Talent',
    'substack': 'Search Substack Writers',
    'devto': 'Search Dev.to Developers',
    'producthunt': 'Search Product Hunt Makers',
    'polywork': 'Search Polywork Profiles',
    'bluesky': 'Search Bluesky Profiles',
    'quora': 'Search Quora Experts',
    'speakerdeck': 'Search Speaker Deck Presenters'
};
