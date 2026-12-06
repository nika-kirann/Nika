const PROFILE = 'ar:profile';
const SESSION = 'ar:session';
const MUTED = 'ar:muted';
const MODE = 'ar:mode';

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
};

export const storage = {
  getProfile: () => read(PROFILE),
  setProfile: (p) => write(PROFILE, p),
  getSession: () => read(SESSION),
  setSession: (s) => write(SESSION, s),
  clearSession: () => write(SESSION, null),
  getMuted: () => read(MUTED) === true,
  setMuted: (m) => write(MUTED, Boolean(m)),
  getMode: () => (read(MODE) === 'COUPLE' ? 'COUPLE' : 'CLASSIC'),
  setMode: (m) => write(MODE, m),
};
