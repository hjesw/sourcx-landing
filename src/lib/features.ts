export type Feature = {
  id: string;
  icon: string;
  title: string;
  tagline: string;
  what: string;
  steps: string[];
  tip: string;
  hue: number;
};

/** Every SourcX feature card: what it does, and how to use it. */
export const FEATURES: Feature[] = [
  {
    id: 'prompts',
    icon: 'search',
    title: 'Forget Google Fatigue',
    tagline: 'Ditch the search. Discover service providers with prompts.',
    what: 'No more hours of searching, scrolling directories and chasing referrals. Tell SourcX what you need in a simple prompt, for example “a performance-marketing agency for a D2C launch” or “a team to build our Android app”, and it finds the service providers that fit.',
    steps: [
      'Open SourcX and type what you need as a prompt.',
      'Add any must-haves, such as budget, timeline or location.',
      'Get a list of matching service providers in seconds.',
      'Save the ones you like to your shortlist.',
    ],
    tip: 'The more specific your prompt, the sharper your results.',
    hue: 230,
  },
  {
    id: 'match',
    icon: 'match',
    title: 'AI Matchmaking',
    tagline: 'Tailored recommendations for your project.',
    what: 'Our AI instantly connects you with top-rated service providers perfectly suited for your project. It weighs your scope, budget, timeline and industry, and explains why each provider is a good fit.',
    steps: [
      'Describe your project, or start from a saved prompt.',
      'Review your ranked recommendations and the reason behind each one.',
      'Refine with filters if you want a different mix.',
      'Shortlist your top matches with one click.',
    ],
    tip: 'Tell the AI what went wrong with past vendors and it will avoid the same pattern.',
    hue: 255,
  },
  {
    id: 'verified',
    icon: 'shield',
    title: 'Vetted & Verified',
    tagline: 'On 20+ parameters.',
    what: 'We check all the boxes so you don’t have to. Every service provider is vetted on more than 20 parameters, including credentials, past work, client reviews, compliance and delivery record, before they reach your shortlist.',
    steps: [
      'Look for the verified badge on any provider profile.',
      'Open the verification summary to see what was checked.',
      'Read client reviews and past project details.',
      'Report anything that looks wrong and our team reviews it.',
    ],
    tip: 'Use the verification summary in your internal approval notes.',
    hue: 275,
  },
  {
    id: 'collab',
    icon: 'people',
    title: 'Effortless Collaboration',
    tagline: 'Chat and manage in one place.',
    what: 'Chat with and manage all your service providers in one place. Streamline communication, share files, compare proposals and get approvals from your team without long email threads.',
    steps: [
      'Open a shortlisted provider and start a chat.',
      'Invite teammates to review proposals and comment.',
      'Compare quotes side by side and request approval.',
      'Keep every message, file and decision in one workspace.',
    ],
    tip: 'Add your finance approver early so decisions don’t stall.',
    hue: 298,
  },
  {
    id: 'onboard',
    icon: 'check',
    title: 'Onboard with Ease',
    tagline: 'Ditch lengthy processes.',
    what: 'Skip the lengthy processes like RFIs, contract signing and documentation. SourcX handles the paperwork in one guided flow, so you cut onboarding time in half and start working sooner.',
    steps: [
      'Choose your provider and click “Start onboarding”.',
      'Use the ready RFI and contract templates, or upload your own.',
      'Sign and collect documents online.',
      'Schedule the kick-off call and start the project.',
    ],
    tip: 'Save your company’s documents once and reuse them for every new provider.',
    hue: 322,
  },
];

export const CATEGORIES = [
  { icon: 'megaphone', title: 'Marketing', text: 'Performance, brand, content and social agencies.' },
  { icon: 'server', title: 'IT services', text: 'Cloud, infrastructure, security and managed IT.' },
  { icon: 'code', title: 'Software development', text: 'Web, mobile, product and AI engineering teams.' },
  { icon: 'people', title: 'HR & recruitment', text: 'Hiring partners, payroll and people operations.' },
  { icon: 'finance', title: 'Finance & legal', text: 'Accounting, compliance, tax and legal advisory.' },
  { icon: 'design', title: 'Design & digital', text: 'UX, branding, video and digital experience studios.' },
];
