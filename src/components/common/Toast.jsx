import { useAppStore } from '../../stores/appStore';

const colors = {
  success: 'bg-primary-500 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-blue-600 text-white',
  warning: 'bg-amber-500 text-white',
};

export default function Toast() {
  const toasts = useAppStore(s => s.toasts);
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map(t => (
        <div key={t.id} className={`px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium animate-slide-up ${colors[t.type] || colors.success}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
