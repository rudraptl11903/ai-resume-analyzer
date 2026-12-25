# AI Career Platform — All Tech Roles

**Analyze. Learn. Match. Get Hired.**

An AI-powered career development workspace built exclusively for the technology industry across **15 core tech domains**: AI & Machine Learning, Data Science & Analytics, Software Development, Web Development, Mobile Application Development, Cloud Computing, DevOps & Infrastructure, Cybersecurity, Networking, UI/UX & Product Design, Blockchain & Web3, Software Testing / QA, Emerging Technologies, Game Development, and Technical Management.

## Features
- **Authentication & Demo Mode**: Firebase Google Sign-In, optional Email/Password auth (when enabled in Firebase Console), clear Apple Sign-In setup notice, and a clearly labeled **Demo Mode** for previewing locally stored sample data.
- **Dashboard**: Interactive technology domain & target role switcher persisted to your profile, 6 KPI summary cards (Resume Match, Tech Job Templates, Internships & Campus, Skills to Learn, Learning Progress, Total Applications), Recharts circular Resume Match chart, Skill Gap Summary, Recommended Courses with verified platform links, AI Career Suggestions, Recent Activity, and Recommended Roles.
- **AI Resume Analyzer**: Upload PDF, DOCX, or TXT (max 5 MB) or paste resume text. Choose any tech domain/role and optionally compare against a custom job description. Extracts categorized technical stacks (languages, frameworks, tools, databases, cloud, certifications, projects, soft skills), Technical Skills Score, Project Quality Suggestions, quick role comparison, downloadable report, and history.
- **Skill Gap & Learning Plan**: Tabbed Skill Gap Breakdown & Week-by-Week Learning Roadmap with Recharts progress chart, Essential vs Optional skills, recommended certifications, verified documentation & course search links, practice exercises, mini/major projects, interview questions, and status tracking.
- **AI Job Finder**: Filter representative templates across all 15 tech domains by Country, State, City, language/framework, company, Campus Placement, work mode, and experience level. Run **Search Live Web Jobs** grounded in Google Search via Gemini, save roles, and evaluate custom job descriptions.
- **My Applications**: Track Saved, Applied, Interview, Offer, and Rejected applications with notes, interview dates, search, sort, and manual entry.
- **AI Career Assistant**: Multi-turn tech coaching chat with optional profile/tech-stack context sharing, Google Search citations, interactive `skill`, `course`, `tutorial`, `project`, `job`, and `roadmap` cards, copy/regenerate actions, and saved sessions.
- **Profile & Settings**: Tech domain direction, portfolio/GitHub/LinkedIn links, categorized editors for languages, frameworks, tools, databases, cloud skills, certifications, and projects, plus Light/Dark/System theme preferences.

## Environment Variables
Configure in `.env` (or AI Studio **Settings > Secrets**):
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser code).
- `APP_URL`: Optional hosted URL reference.

## Firebase Setup
Firebase configuration is stored in `firebase-applet-config.json` and Firestore security rules live in `firestore.rules`. Every user's profile, resume metadata, analyses, roadmaps, saved jobs, applications, and chat history are isolated under `/users/{userId}/...` with strict owner-only rules.

- Google Sign-In is configured out of the box.
- To enable Email/Password or Apple Sign-In, activate those providers in the Firebase Console under **Authentication > Sign-in method**.

## Demo Mode
Click **Preview in Demo Mode** on the login page to explore every workflow with explicitly labeled sample data stored in `localStorage`. Demo data is never presented as verified live job postings or official ATS scores.

## Scripts
- `npm run dev` — Start Express + Vite full-stack server on port 3000.
- `npm run build` — Build frontend bundle (`dist/`) and server bundle (`dist/server.js`).
- `npm start` — Run the production server.
- `npm run lint` — Type-check the TypeScript codebase.
