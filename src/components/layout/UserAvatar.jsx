import { useAppStore } from '../../stores/appStore';

export default function UserAvatar() {
  const user = useAppStore(s => s.user);
  if (!user) return null;

  return (
    <div className="flex items-center gap-2.5">
      {user.slackImageUrl ? (
        <img src={user.slackImageUrl} alt={user.name} className="w-8 h-8 rounded-full" />
      ) : (
        <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-semibold">
          {user.firstName?.[0] || '?'}
        </div>
      )}
      <div className="hidden sm:block text-right">
        <div className="text-sm font-medium leading-tight">{user.name}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 leading-tight">{user.title || user.email}</div>
      </div>
    </div>
  );
}
