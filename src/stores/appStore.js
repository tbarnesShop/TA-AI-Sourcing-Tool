import { create } from 'zustand';

export const useAppStore = create((set, get) => ({
  user: null,
  darkMode: localStorage.getItem('talentScoutDarkMode') === 'true',
  sidebarCollapsed: window.innerWidth < 1024,
  toasts: [],

  toggleDarkMode: () => {
    const next = !get().darkMode;
    localStorage.setItem('talentScoutDarkMode', next.toString());
    set({ darkMode: next });
  },

  toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  showToast: (message, type = 'success', duration = 3000) => {
    const id = Date.now() + Math.random();
    set(s => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), duration);
  },

  initUser: async () => {
    try {
      if (typeof quick !== 'undefined' && quick.id) {
        const u = await quick.id.waitForUser();
        set({
          user: {
            email: u.email,
            name: u.fullName,
            firstName: u.firstName,
            slackId: u.slackId,
            slackHandle: u.slackHandle,
            slackImageUrl: u.slackImageUrl,
            title: u.title,
            github: u.github,
          },
        });
      }
    } catch (err) {
      console.error('Identity init error:', err);
    }
  },

  setUser: (user) => set({ user }),
}));
