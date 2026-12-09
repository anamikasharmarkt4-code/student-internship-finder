(function (global) {
  'use strict';

  const APPLICATION_STATUSES = ['Applied', 'In Review', 'Interview', 'Offer', 'Rejected'];

  const COMMON_SKILLS = [
    'HTML/CSS',
    'JavaScript',
    'Python',
    'Excel',
    'Canva',
    'Git',
    'SQL',
    'React',
    'Communication',
    'Content Writing',
    'Data Entry',
    'Figma',
  ];

  const INTERNSHIPS = [
    {
      id: 'int-101',
      title: 'Web Fundamentals & Docs Intern',
      company: 'OpenCampus Labs',
      initials: 'OC',
      location: 'Remote (India)',
      workMode: 'Remote',
      eligibleYears: ['1st Year', '2nd Year'],
      beginnerFriendly: true,
      requiredSkills: ['HTML/CSS', 'Git', 'Communication'],
      deadline: '2026-12-20',
      duration: '8 Weeks · Part-time (10 hrs/wk)',
      compensation: '₹5,000/month stipend + Certificate',
      sourceUrl: 'https://example.org/opencampus-web-docs-intern',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 7, 2026',
      summary:
        'Help maintain beginner student guide pages, fix simple layout bugs, and test mobile responsiveness with mentor code reviews.',
      responsibilities: [
        'Update static documentation pages using semantic HTML and clean CSS.',
        'Submit small pull requests using basic Git branches and commit messages.',
        'Document setup steps clearly for incoming first-year contributors.',
      ],
      beginnerTips:
        'No prior internship required. Sharing a simple class project or GitHub page helps reviewers understand your comfort with HTML/CSS.',
    },
    {
      id: 'int-102',
      title: 'Python Automation & Campus Data Intern',
      company: 'CivicPulse Foundation',
      initials: 'CP',
      location: 'Remote (Pan-India)',
      workMode: 'Remote',
      eligibleYears: ['1st Year', '2nd Year'],
      beginnerFriendly: true,
      requiredSkills: ['Python', 'Excel', 'Data Entry'],
      deadline: '2026-12-16',
      duration: '6 Weeks · Flexible hours',
      compensation: '₹4,500/month stipend',
      sourceUrl: 'https://example.org/civicpulse-python-data',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 8, 2026',
      summary:
        'Clean public education CSV datasets using introductory Python scripts and spreadsheet checks alongside a volunteer data mentor.',
      responsibilities: [
        'Write small Python scripts to check missing values and format CSV columns.',
        'Cross-verify cleaned summary sheets in Excel or Google Sheets.',
        'Join a 30-minute weekly review call to learn basic data hygiene.',
      ],
      beginnerTips:
        'Basic loops, lists, and dictionaries in Python are enough to apply—sample starter templates are provided after shortlisting.',
    },
    {
      id: 'int-103',
      title: 'Student Community & Visual Design Intern',
      company: 'LearnBridge EdTech',
      initials: 'LB',
      location: 'Bengaluru',
      workMode: 'Hybrid',
      eligibleYears: ['1st Year', '2nd Year', '3rd Year'],
      beginnerFriendly: true,
      requiredSkills: ['Canva', 'Communication', 'Content Writing'],
      deadline: '2026-12-28',
      duration: '2 Months · Hybrid (2 days/wk)',
      compensation: '₹6,000/month stipend',
      sourceUrl: 'https://example.org/learnbridge-community-design',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 5, 2026',
      summary:
        'Create workshop posters, student newsletters, and beginner study carousels for college coding clubs.',
      responsibilities: [
        'Design clean event flyers and social slides in Canva using brand templates.',
        'Draft clear, friendly announcements and recap emails for campus attendees.',
        'Collect feedback polls after beginner webinars.',
      ],
      beginnerTips:
        'Include 2–3 college fest posters or slide decks you made—professional agency experience is not expected.',
    },
    {
      id: 'int-104',
      title: 'Junior QA & Bug Triage Intern',
      company: 'PocketLedger App',
      initials: 'PL',
      location: 'Pune',
      workMode: 'On-site',
      eligibleYears: ['1st Year', '2nd Year'],
      beginnerFriendly: true,
      requiredSkills: ['Communication', 'Excel', 'HTML/CSS'],
      deadline: '2026-12-14',
      duration: '8 Weeks · Winter Break Friendly',
      compensation: '₹7,000/month stipend',
      sourceUrl: 'https://example.org/pocketledger-qa-intern',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 6, 2026',
      summary:
        'Test new student budgeting features on mobile & web, log reproducible bug steps, and verify fixes with the QA lead.',
      responsibilities: [
        'Follow structured test checklists before weekly app releases.',
        'Write clear bug reports with screenshots and expected vs. actual behavior.',
        'Track verified test cases in a shared spreadsheet.',
      ],
      beginnerTips:
        'Attention to detail matters far more than coding speed. Great entry point into software teams for 1st-year students.',
    },
    {
      id: 'int-105',
      title: 'Intro Frontend UI Trainee',
      company: 'PixelSprout Studio',
      initials: 'PS',
      location: 'Remote',
      workMode: 'Remote',
      eligibleYears: ['1st Year', '2nd Year'],
      beginnerFriendly: true,
      requiredSkills: ['HTML/CSS', 'JavaScript', 'Figma'],
      deadline: '2027-01-05',
      duration: '10 Weeks · Part-time',
      compensation: '₹6,500/month stipend',
      sourceUrl: 'https://example.org/pixelsprout-frontend-trainee',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 8, 2026',
      summary:
        'Translate simple Figma component cards into accessible HTML, CSS, and vanilla JavaScript widgets.',
      responsibilities: [
        'Build responsive landing page sections from annotated Figma frames.',
        'Add basic interactive states (modals, tabs, form feedback) in JavaScript.',
        'Run accessibility contrast and keyboard-navigation checks.',
      ],
      beginnerTips:
        'No framework required. A clean static portfolio or even one small JavaScript mini-project is plenty.',
    },
    {
      id: 'int-106',
      title: 'Research & Technical Writing Intern',
      company: 'DevStart Digest',
      initials: 'DS',
      location: 'Remote',
      workMode: 'Remote',
      eligibleYears: ['1st Year', '2nd Year', '3rd Year'],
      beginnerFriendly: true,
      requiredSkills: ['Content Writing', 'Python', 'Communication'],
      deadline: '2026-12-24',
      duration: '6 Weeks · Remote',
      compensation: '₹4,000/month stipend + Published Bylines',
      sourceUrl: 'https://example.org/devstart-tech-writing',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 4, 2026',
      summary:
        'Write clear, beginner-friendly walkthroughs explaining core programming concepts and starter tools for college freshmen.',
      responsibilities: [
        'Draft 1–2 short tutorials per week aimed at absolute beginners.',
        'Test every code snippet in a fresh environment before publishing.',
        'Incorporate editorial feedback from senior student editors.',
      ],
      beginnerTips:
        'Share a blog post, class notes, or README you wrote clearly—clarity beats jargon.',
    },
    {
      id: 'int-107',
      title: 'SQL & Operations Analytics Intern',
      company: 'GreenCart Logistics',
      initials: 'GC',
      location: 'Hyderabad',
      workMode: 'Hybrid',
      eligibleYears: ['2nd Year', '3rd Year'],
      beginnerFriendly: false,
      requiredSkills: ['SQL', 'Excel', 'Python'],
      deadline: '2026-12-22',
      duration: '3 Months · Hybrid',
      compensation: '₹12,000/month stipend',
      sourceUrl: 'https://example.org/greencart-ops-analytics',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 3, 2026',
      summary:
        'Analyze delivery turnaround trends using SQL queries and build weekly operations dashboards for regional leads.',
      responsibilities: [
        'Write multi-table SQL joins and aggregations on staging databases.',
        'Automate weekly KPI summaries in spreadsheets and Python notebooks.',
        'Present bottleneck observations in Friday ops standups.',
      ],
      beginnerTips:
        'Recommended for students comfortable with intermediate SQL joins and basic data analysis.',
    },
    {
      id: 'int-108',
      title: 'React Product Engineering Intern',
      company: 'CloudKite Systems',
      initials: 'CK',
      location: 'Bengaluru',
      workMode: 'On-site',
      eligibleYears: ['2nd Year', '3rd Year', 'Final Year'],
      beginnerFriendly: false,
      requiredSkills: ['React', 'JavaScript', 'Git'],
      deadline: '2026-12-30',
      duration: '4 Months · Full-time / Co-op',
      compensation: '₹18,000/month stipend',
      sourceUrl: 'https://example.org/cloudkite-react-intern',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 2, 2026',
      summary:
        'Collaborate with product engineers to build reusable React dashboard views and integrate REST endpoints.',
      responsibilities: [
        'Implement modular React components with clean state management.',
        'Write component unit tests and participate in peer code reviews.',
        'Debug API integration issues alongside backend engineers.',
      ],
      beginnerTips:
        'Expect a short coding assignment in React and JavaScript during screening.',
    },
    {
      id: 'int-109',
      title: 'Campus Event & Outreach Coordinator Intern',
      company: 'SkillBridge India',
      initials: 'SB',
      location: 'Delhi NCR',
      workMode: 'Hybrid',
      eligibleYears: ['1st Year', '2nd Year'],
      beginnerFriendly: true,
      requiredSkills: ['Communication', 'Excel', 'Canva'],
      deadline: '2027-01-10',
      duration: '8 Weeks · Campus Flexible',
      compensation: '₹5,500/month stipend',
      sourceUrl: 'https://example.org/skillbridge-outreach',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 7, 2026',
      summary:
        'Coordinate beginner career Q&A sessions with alumni mentors, manage registration sheets, and support student outreach.',
      responsibilities: [
        'Maintain attendee registration and feedback trackers in Excel.',
        'Coordinate speaker reminders and Q&A moderation checklists.',
        'Create simple event recap summaries for campus clubs.',
      ],
      beginnerTips:
        'Ideal if you enjoy organizing college club events and want structured exposure to campus operations.',
    },
    {
      id: 'int-110',
      title: 'Beginner Data Labeling & Accessibility Audit Intern',
      company: 'InclusiveWeb Initiative',
      initials: 'IW',
      location: 'Remote',
      workMode: 'Remote',
      eligibleYears: ['1st Year'],
      beginnerFriendly: true,
      requiredSkills: ['HTML/CSS', 'Data Entry', 'Communication'],
      deadline: '2026-12-18',
      duration: '5 Weeks · 1st-Year Exclusive Cohort',
      compensation: '₹4,000/month stipend + Mentorship',
      sourceUrl: 'https://example.org/inclusiveweb-1st-year-cohort',
      curatedBy: 'Campus Placement Volunteer · Verified Dec 9, 2026',
      summary:
        'Audit public educational websites for missing alt-text, heading order, and keyboard focus states with guided training.',
      responsibilities: [
        'Review assigned pages using a structured web accessibility checklist.',
        'Log missing image descriptions and contrast issues accurately.',
        'Suggest clear, beginner-friendly alt-text improvements.',
      ],
      beginnerTips:
        'Specifically designed for first-year students taking their very first step into tech—training is included in week 1.',
    },
  ];

  const DEFAULT_PROFILE = {
    name: 'Aarav Sharma',
    year: '1st Year',
    roleMode: 'Student',
    skills: ['HTML/CSS', 'Python', 'Communication'],
  };

  const DEFAULT_SAVED_IDS = ['int-101', 'int-105'];

  const DEFAULT_APPLICATIONS = [
    {
      id: 'app-1',
      internshipId: 'int-110',
      title: 'Beginner Data Labeling & Accessibility Audit Intern',
      company: 'InclusiveWeb Initiative',
      workMode: 'Remote',
      location: 'Remote',
      appliedDate: '2026-12-06',
      status: 'In Review',
      sourceUrl: 'https://example.org/inclusiveweb-1st-year-cohort',
      notes: 'Submitted short accessibility checklist sample from college lab.',
    },
    {
      id: 'app-2',
      internshipId: 'int-102',
      title: 'Python Automation & Campus Data Intern',
      company: 'CivicPulse Foundation',
      workMode: 'Remote',
      location: 'Remote (Pan-India)',
      appliedDate: '2026-12-03',
      status: 'Applied',
      sourceUrl: 'https://example.org/civicpulse-python-data',
      notes: 'Used campus placement volunteer referral checklist before applying.',
    },
  ];

  global.MockData = {
    APPLICATION_STATUSES,
    COMMON_SKILLS,
    INTERNSHIPS,
    DEFAULT_PROFILE,
    DEFAULT_SAVED_IDS,
    DEFAULT_APPLICATIONS,
  };
})(window);
