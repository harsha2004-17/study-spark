export interface NavigationCTA {
  showCTA: boolean;
  label?: string;
  route?: string;
  icon?: string;
}

interface NavigationMapItem {
  label: string;
  route: string;
  icon: string;
  keywords: string[];
}

// Configuration driven mapping of chatbot text intents to internal router paths
const NAVIGATION_MAP: NavigationMapItem[] = [
  {
    label: 'Generate Quiz',
    route: '/auth',
    icon: '🚀',
    keywords: [
      'generate quiz',
      'quiz generation',
      'create quiz',
      'upload pdf',
      'upload notes'
    ]
  },
  {
    label: 'Start Topic Practice',
    route: '/auth',
    icon: '🎯',
    keywords: [
      'topic practice',
      'start practicing'
    ]
  },
  {
    label: 'Sign In',
    route: '/auth',
    icon: '🔑',
    keywords: [
      'sign in',
      'sign up',
      'login',
      'register',
      'create account'
    ]
  },
  {
    label: 'Go to Dashboard',
    route: '/dashboard',
    icon: '📊',
    keywords: [
      'dashboard'
    ]
  }
];

/**
 * detectNavigation - Inspects the assistant's reply and returns navigation details if a match is found.
 */
export const detectNavigation = (content: string): NavigationCTA => {
  if (!content) return { showCTA: false };

  const lowercaseContent = content.toLowerCase();

  // Find the first matching group based on keywords configuration order
  for (const item of NAVIGATION_MAP) {
    for (const keyword of item.keywords) {
      if (lowercaseContent.includes(keyword)) {
        return {
          showCTA: true,
          label: item.label,
          route: item.route,
          icon: item.icon,
        };
      }
    }
  }

  return { showCTA: false };
};
