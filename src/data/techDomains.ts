export interface TechResourceTemplate {
  title: string;
  provider: string;
  costLabel: string;
  url: string;
}

export interface TechDomainConfig {
  id: string;
  name: string;
  shortName: string;
  roles: string[];
  coreSkills: string[];
  certifications: string[];
  courses: TechResourceTemplate[];
  careerTip: string;
}

export const TECH_DOMAINS: TechDomainConfig[] = [
  {
    id: 'ai-ml',
    name: 'Artificial Intelligence and Machine Learning',
    shortName: 'AI & ML',
    roles: [
      'AI Engineer',
      'ML Engineer',
      'Generative AI Engineer',
      'NLP Engineer',
      'Computer Vision Engineer',
      'Deep Learning Engineer',
      'LLM Engineer',
      'AI Research Engineer',
      'Prompt Engineer',
      'MLOps Engineer',
      'AI Agent Developer',
    ],
    coreSkills: ['Python', 'NumPy', 'Pandas', 'Mathematics', 'Machine Learning', 'Deep Learning', 'PyTorch', 'LLMs', 'APIs', 'MLOps'],
    certifications: ['TensorFlow / Deep Learning Specialization', 'AWS Certified Machine Learning', 'Google Cloud ML Engineer'],
    courses: [
      { title: 'Machine Learning Specialization', provider: 'Coursera', costLabel: 'Free to audit', url: 'https://www.coursera.org/search?query=Machine%20Learning%20Specialization' },
      { title: 'Intro to Deep Learning & LLMs', provider: 'Kaggle', costLabel: 'Free', url: 'https://www.kaggle.com/search?q=machine+learning' },
      { title: 'PyTorch & GenAI Tutorials', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=pytorch+llm+engineering+tutorial' },
      { title: 'Python Official Docs', provider: 'Python Documentation', costLabel: 'Free', url: 'https://docs.python.org/3/' },
    ],
    careerTip: 'Build 2 deployed ML/LLM projects with evaluation benchmarks, clean APIs, and reproducible GitHub READMEs.',
  },
  {
    id: 'data-science',
    name: 'Data Science and Analytics',
    shortName: 'Data & Analytics',
    roles: [
      'Data Scientist',
      'Data Analyst',
      'Business Intelligence Analyst',
      'Data Engineer',
      'Big Data Engineer',
      'Analytics Engineer',
      'ETL Developer',
      'Data Architect',
      'Database Administrator',
    ],
    coreSkills: ['SQL', 'Python', 'Excel', 'Statistics', 'Power BI', 'Tableau', 'ETL', 'Data Warehousing', 'Data Visualization'],
    certifications: ['Google Data Analytics Certificate', 'Microsoft Power BI Data Analyst (PL-300)', 'dbt Analytics Engineering'],
    courses: [
      { title: 'SQL & Data Analysis Paths', provider: 'Kaggle', costLabel: 'Free', url: 'https://www.kaggle.com/search?q=SQL+data+analysis' },
      { title: 'Power BI & Analytics Training', provider: 'Microsoft Learn', costLabel: 'Free', url: 'https://learn.microsoft.com/en-us/search/?terms=data+analyst+power+bi' },
      { title: 'Data Engineering Essentials', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=Data%20Engineering' },
      { title: 'SQL Window Functions & Modeling', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=sql+data+analyst+full+course' },
    ],
    careerTip: 'Pair SQL window functions with a clean BI dashboard or data pipeline case study that quantifies business impact.',
  },
  {
    id: 'software-dev',
    name: 'Software Development',
    shortName: 'Software Dev',
    roles: [
      'Software Engineer',
      'Software Developer',
      'Java Developer',
      'Python Developer',
      'C Developer',
      'C++ Developer',
      'C# Developer',
      '.NET Developer',
      'Go Developer',
      'Rust Developer',
    ],
    coreSkills: ['Data Structures', 'Algorithms', 'OOP', 'Git', 'SQL', 'Testing', 'REST APIs', 'System Design', 'Linux'],
    certifications: ['Oracle Certified Java Programmer', 'Microsoft .NET Fundamentals', 'GitHub Foundations'],
    courses: [
      { title: 'CS & DSA Practice Tracks', provider: 'GeeksforGeeks', costLabel: 'Free / Paid', url: 'https://www.geeksforgeeks.org/data-structures/' },
      { title: 'C# and .NET Learning Path', provider: 'Microsoft Learn', costLabel: 'Free', url: 'https://learn.microsoft.com/en-us/search/?terms=dotnet+csharp' },
      { title: 'Python Official Tutorial', provider: 'Python Documentation', costLabel: 'Free', url: 'https://docs.python.org/3/tutorial/' },
      { title: 'System Design Primer on GitHub', provider: 'GitHub', costLabel: 'Free', url: 'https://github.com/donnemartin/system-design-primer' },
    ],
    careerTip: 'Balance consistent DSA practice with clean, unit-tested backend or CLI projects demonstrating strong design patterns.',
  },
  {
    id: 'web-dev',
    name: 'Web Development',
    shortName: 'Web Dev',
    roles: [
      'Frontend Developer',
      'Backend Developer',
      'Full Stack Developer',
      'React Developer',
      'Angular Developer',
      'Vue Developer',
      'Node.js Developer',
      'MERN Stack Developer',
      'Django Developer',
      'Spring Boot Developer',
      'PHP Developer',
      'WordPress Developer',
    ],
    coreSkills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Tailwind CSS', 'REST APIs', 'Git', 'SQL'],
    certifications: ['Meta Front-End Developer Certificate', 'freeCodeCamp Full Stack Certification', 'AWS Developer Associate'],
    courses: [
      { title: 'Modern Web Platform Reference', provider: 'MDN Web Docs', costLabel: 'Free', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development' },
      { title: 'Official React Documentation', provider: 'React Documentation', costLabel: 'Free', url: 'https://react.dev/learn' },
      { title: 'Full Stack Curriculum', provider: 'freeCodeCamp', costLabel: 'Free', url: 'https://www.freecodecamp.org/news/search/?query=full%20stack%20web%20development' },
      { title: 'Node.js & Express API Guide', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=nodejs+typescript+rest+api+tutorial' },
    ],
    careerTip: 'Ship responsive, accessible full-stack apps with authentication, database persistence, and live deployment links.',
  },
  {
    id: 'mobile-dev',
    name: 'Mobile Application Development',
    shortName: 'Mobile Dev',
    roles: [
      'Android Developer',
      'Kotlin Developer',
      'iOS Developer',
      'Swift Developer',
      'Flutter Developer',
      'React Native Developer',
    ],
    coreSkills: ['Kotlin', 'Swift', 'Flutter', 'React Native', 'Jetpack Compose', 'REST APIs', 'State Management', 'Local Storage', 'Testing'],
    certifications: ['Associate Android Developer Track', 'Meta React Native Specialization'],
    courses: [
      { title: 'Android Developers Official Training', provider: 'Android Developers', costLabel: 'Free', url: 'https://developer.android.com/courses' },
      { title: 'Kotlin & Compose Crash Courses', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=kotlin+jetpack+compose+android+tutorial' },
      { title: 'Flutter & React Native Courses', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=flutter%20react%20native' },
    ],
    careerTip: 'Highlight offline caching, clean MVVM architecture, and smooth performance across device sizes in your app demos.',
  },
  {
    id: 'cloud',
    name: 'Cloud Computing',
    shortName: 'Cloud',
    roles: [
      'Cloud Engineer',
      'AWS Engineer',
      'Azure Engineer',
      'Google Cloud Engineer',
      'Cloud Architect',
      'Cloud Administrator',
    ],
    coreSkills: ['AWS', 'Azure', 'Google Cloud', 'Linux', 'Networking', 'IAM', 'Containers', 'Serverless', 'Terraform'],
    certifications: ['AWS Certified Solutions Architect Associate', 'Azure Administrator (AZ-104)', 'Google Associate Cloud Engineer'],
    courses: [
      { title: 'AWS Cloud Essentials', provider: 'AWS Skill Builder', costLabel: 'Free tier', url: 'https://skillbuilder.aws/' },
      { title: 'Google Cloud Training Labs', provider: 'Google Cloud Skills Boost', costLabel: 'Free / Credits', url: 'https://www.cloudskillsboost.google/' },
      { title: 'Azure Fundamentals (AZ-900)', provider: 'Microsoft Learn', costLabel: 'Free', url: 'https://learn.microsoft.com/en-us/search/?terms=az-900+azure+fundamentals' },
    ],
    careerTip: 'Document architecture diagrams and cost-optimized deployments using Infrastructure as Code (Terraform/Bicep).',
  },
  {
    id: 'devops',
    name: 'DevOps and Infrastructure',
    shortName: 'DevOps',
    roles: [
      'DevOps Engineer',
      'Site Reliability Engineer',
      'Platform Engineer',
      'Infrastructure Engineer',
      'Kubernetes Engineer',
      'Linux Administrator',
    ],
    coreSkills: ['Linux', 'Git', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Monitoring', 'Scripting', 'Cloud'],
    certifications: ['Certified Kubernetes Administrator (CKA)', 'HashiCorp Terraform Associate', 'AWS DevOps Engineer'],
    courses: [
      { title: 'Docker & Kubernetes Deep Dives', provider: 'freeCodeCamp', costLabel: 'Free', url: 'https://www.freecodecamp.org/news/search/?query=kubernetes%20docker%20devops' },
      { title: 'CI/CD & GitHub Actions Docs', provider: 'GitHub', costLabel: 'Free', url: 'https://docs.github.com/en/actions' },
      { title: 'DevOps Engineering Roadmap', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=devops+full+course+terraform+kubernetes' },
    ],
    careerTip: 'Automate an end-to-end CI/CD pipeline with container scanning, observability dashboards, and rollback safety.',
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    shortName: 'Cybersecurity',
    roles: [
      'Cybersecurity Analyst',
      'SOC Analyst',
      'Ethical Hacker',
      'Penetration Tester',
      'Security Engineer',
      'Application Security Engineer',
      'Cloud Security Engineer',
      'Digital Forensics Analyst',
      'Security Operations Engineer',
    ],
    coreSkills: ['Networking', 'Linux', 'Security Fundamentals', 'SIEM', 'Threat Detection', 'Incident Response', 'OWASP Top 10', 'Python'],
    certifications: ['CompTIA Security+', 'Cisco Junior Cybersecurity Analyst', 'ISC2 Certified in Cybersecurity (CC)'],
    courses: [
      { title: 'Cybersecurity Career Path', provider: 'Cisco Networking Academy', costLabel: 'Free', url: 'https://www.netacad.com/' },
      { title: 'Cybersecurity Fundamentals', provider: 'IBM SkillsBuild', costLabel: 'Free', url: 'https://skillsbuild.org/students/course-catalog?search=cybersecurity' },
      { title: 'SOC & Threat Hunting Labs', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=soc+analyst+cybersecurity+full+course' },
      { title: 'Security+ Prep Courses', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=cybersecurity%20analyst' },
    ],
    careerTip: 'Document ethical home-lab exercises (SIEM alerts, packet captures, vulnerability triage) in a clean write-up portfolio.',
  },
  {
    id: 'networking',
    name: 'Networking',
    shortName: 'Networking',
    roles: [
      'Network Engineer',
      'Network Administrator',
      'Network Security Engineer',
      'System Administrator',
      'IT Support Engineer',
    ],
    coreSkills: ['TCP/IP', 'DNS', 'DHCP', 'Routing & Switching', 'VLANs', 'Firewalls', 'Linux', 'Troubleshooting', 'VPNs'],
    certifications: ['Cisco CCNA', 'CompTIA Network+', 'CompTIA A+'],
    courses: [
      { title: 'Networking Basics & CCNA Tracks', provider: 'Cisco Networking Academy', costLabel: 'Free / Paid', url: 'https://www.netacad.com/' },
      { title: 'CompTIA Network+ Study Series', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=comptia+network+plus+full+course' },
      { title: 'Windows & Linux Admin Guides', provider: 'Microsoft Learn', costLabel: 'Free', url: 'https://learn.microsoft.com/en-us/search/?terms=network+administration' },
    ],
    careerTip: 'Practice subnetting, Packet Tracer topologies, and structured OSI-layer troubleshooting scenarios.',
  },
  {
    id: 'uiux',
    name: 'UI/UX and Product Design',
    shortName: 'UI/UX Design',
    roles: [
      'UI Designer',
      'UX Designer',
      'UI/UX Designer',
      'Product Designer',
      'Figma Designer',
      'Design Systems Engineer',
    ],
    coreSkills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Systems', 'Accessibility', 'Information Architecture', 'HTML/CSS'],
    certifications: ['Google UX Design Certificate', 'Interaction Design Foundation Courses'],
    courses: [
      { title: 'UX Design Specialization', provider: 'Coursera', costLabel: 'Free to audit', url: 'https://www.coursera.org/search?query=Google%20UX%20Design' },
      { title: 'Figma & Design Systems Tutorials', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=figma+design+systems+ui+ux+course' },
      { title: 'Web Accessibility Standards', provider: 'MDN Web Docs', costLabel: 'Free', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility' },
    ],
    careerTip: 'Present 3 detailed case studies highlighting research insights, iterations, accessibility choices, and final metrics.',
  },
  {
    id: 'blockchain',
    name: 'Blockchain and Web3',
    shortName: 'Blockchain',
    roles: [
      'Blockchain Developer',
      'Web3 Developer',
      'Solidity Developer',
      'Smart Contract Developer',
    ],
    coreSkills: ['Solidity', 'Ethereum', 'Smart Contracts', 'JavaScript/TypeScript', 'Cryptography Basics', 'Web3.js / Ethers.js', 'Security Auditing'],
    certifications: ['Cyfrin / Foundry Smart Contract Path', 'IBM Blockchain Essentials'],
    courses: [
      { title: 'Solidity & Smart Contract Course', provider: 'freeCodeCamp', costLabel: 'Free', url: 'https://www.freecodecamp.org/news/search/?query=solidity%20blockchain' },
      { title: 'Blockchain Development Basics', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=blockchain%20developer' },
      { title: 'Smart Contract Security Audits', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=solidity+smart+contract+security+tutorial' },
    ],
    careerTip: 'Emphasize gas optimization, automated fuzz/unit testing, and reentrancy protections on every contract repo.',
  },
  {
    id: 'testing',
    name: 'Software Testing',
    shortName: 'QA & Testing',
    roles: [
      'QA Engineer',
      'Manual Tester',
      'Automation Tester',
      'Selenium Tester',
      'SDET',
      'Performance Testing Engineer',
    ],
    coreSkills: ['Test Planning', 'Selenium', 'Playwright', 'Cypress', 'API Testing', 'Postman', 'SQL', 'CI/CD', 'JMeter'],
    certifications: ['ISTQB Foundation Level', 'Test Automation University Badges'],
    courses: [
      { title: 'Playwright & Selenium Automation', provider: 'freeCodeCamp', costLabel: 'Free', url: 'https://www.freecodecamp.org/news/search/?query=test%20automation%20playwright%20selenium' },
      { title: 'QA & SDET Interview Prep', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=sdet+automation+testing+full+course' },
      { title: 'Software Testing Courses', provider: 'NPTEL', costLabel: 'Free to learn', url: 'https://nptel.ac.in/courses?search=software%20testing' },
    ],
    careerTip: 'Showcase an automated test framework with API + UI coverage running inside GitHub Actions with HTML reports.',
  },
  {
    id: 'emerging',
    name: 'Emerging Technologies',
    shortName: 'Emerging Tech',
    roles: [
      'IoT Engineer',
      'Embedded Systems Engineer',
      'Robotics Engineer',
      'AR/VR Developer',
      'Computer Graphics Developer',
      'Edge AI Engineer',
      'Quantum Computing Developer',
    ],
    coreSkills: ['C/C++', 'Python', 'Microcontrollers', 'RTOS', 'ROS', 'MQTT', 'Linear Algebra', 'Shaders/OpenGL', 'Hardware Debugging'],
    certifications: ['Cisco Introduction to IoT', 'NVIDIA Jetson / Edge AI Labs'],
    courses: [
      { title: 'IoT & Embedded Fundamentals', provider: 'Cisco Networking Academy', costLabel: 'Free', url: 'https://www.netacad.com/' },
      { title: 'Embedded Systems & Robotics', provider: 'NPTEL', costLabel: 'Free to learn', url: 'https://nptel.ac.in/courses?search=embedded%20systems%20iot' },
      { title: 'Quantum & Edge AI Tutorials', provider: 'edX', costLabel: 'Free to audit', url: 'https://www.edx.org/search?q=iot+robotics+quantum' },
    ],
    careerTip: 'Include short video demos and schematic/architecture diagrams showing hardware-software integration clearly.',
  },
  {
    id: 'game-dev',
    name: 'Game Development',
    shortName: 'Game Dev',
    roles: [
      'Game Developer',
      'Unity Developer',
      'Unreal Engine Developer',
      'Game Programmer',
    ],
    coreSkills: ['C#', 'C++', 'Unity', 'Unreal Engine', '3D Math', 'Physics', 'Shaders', 'Game Design', 'Optimization'],
    certifications: ['Unity Certified Associate Programmer', 'Unreal Engine Authorized Learning Path'],
    courses: [
      { title: 'Unity & C# Full Course', provider: 'freeCodeCamp', costLabel: 'Free', url: 'https://www.freecodecamp.org/news/search/?query=unity%20unreal%20game%20development' },
      { title: 'Unreal Engine C++ Tutorials', provider: 'YouTube', costLabel: 'Free', url: 'https://www.youtube.com/results?search_query=unreal+engine+5+cpp+beginner+course' },
      { title: 'Game Design & Graphics Courses', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=game%20development' },
    ],
    careerTip: 'Publish 2 playable mini-games with crisp controls and a short breakdown of profiling and architecture choices.',
  },
  {
    id: 'tech-management',
    name: 'Technical Management',
    shortName: 'Tech Management',
    roles: [
      'Technical Product Manager',
      'IT Project Manager',
      'Scrum Master',
      'Solutions Architect',
      'Technical Business Analyst',
    ],
    coreSkills: ['Agile / Scrum', 'Roadmapping', 'System Architecture', 'SQL / Metrics', 'Stakeholder Management', 'API Literacy', 'Jira'],
    certifications: ['Professional Scrum Master (PSM I)', 'AWS Solutions Architect', 'PMI-ACP / PMP'],
    courses: [
      { title: 'Technical Product Management', provider: 'Coursera', costLabel: 'Search listing', url: 'https://www.coursera.org/search?query=technical%20product%20management' },
      { title: 'IT Project Management & Agile', provider: 'IBM SkillsBuild', costLabel: 'Free', url: 'https://skillsbuild.org/students/course-catalog?search=agile' },
      { title: 'Solutions Architecture Prep', provider: 'AWS Skill Builder', costLabel: 'Free tier', url: 'https://skillbuilder.aws/' },
    ],
    careerTip: 'Demonstrate technical fluency through PRDs, architecture trade-off memos, and measurable delivery metrics.',
  },
];

export const ALL_TECH_ROLES: string[] = TECH_DOMAINS.flatMap((d) => d.roles);

export function findDomainById(id?: string): TechDomainConfig {
  return TECH_DOMAINS.find((d) => d.id === id) ?? TECH_DOMAINS[0];
}

export function findDomainByRole(role?: string): TechDomainConfig {
  if (!role) return TECH_DOMAINS[0];
  const lower = role.toLowerCase();
  return (
    TECH_DOMAINS.find(
      (d) =>
        d.name.toLowerCase() === lower ||
        d.roles.some((r) => r.toLowerCase() === lower || r.toLowerCase().includes(lower) || lower.includes(r.toLowerCase()))
    ) ?? TECH_DOMAINS[0]
  );
}
