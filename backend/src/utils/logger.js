const ts = () => new Date().toISOString();

export const logger = {
  info: (...args) => console.log(ts(), '[info]', ...args),
  warn: (...args) => console.warn(ts(), '[warn]', ...args),
  error: (...args) => console.error(ts(), '[error]', ...args),
  debug: (...args) => {
    if (process.env.LOG_LEVEL === 'debug') console.log(ts(), '[debug]', ...args);
  },
};
