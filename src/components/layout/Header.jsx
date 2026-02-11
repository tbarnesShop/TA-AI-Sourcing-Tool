import { useLocation } from 'react-router-dom';
import { useAppStore } from '../../stores/appStore';
import UserAvatar from './UserAvatar';
import DarkModeToggle from '../common/DarkModeToggle';

const titles = {
  '/': 'Dashboard',
  '/sourcer': 'AI Sourcer',
  '/search': 'Search Builder',
  '/resumes': 'Resume Intelligence',
  '/warroom': 'War Room',
  '/analytics': 'Analytics',
};

export default function Header() {
  const { pathname } = useLocation();
  const base = '/' + (pathname.split('/')[1] || '');
  const title = titles[base] || 'Talent Sourcing Hub';

  return (
    <header className="h-16 shrink-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-6">
      <div>
        <h1 className="text-lg font-semibold">{title}</h1>
      </div>
      <div className="flex items-center gap-4">
        <DarkModeToggle />
        <UserAvatar />
      </div>
    </header>
  );
}
