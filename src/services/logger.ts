type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  level: LogLevel;
  scope: string;
  message: string;
  data?: any;
  timestamp: string;
}

const LOG_KEY = 'mock_supabase_logs';

function readLogs(): LogEntry[] {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLogs(entries: LogEntry[]) {
  localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-500))); // keep last 500
}

export const logger = {
  log(level: LogLevel, scope: string, message: string, data?: any) {
    const entry: LogEntry = { level, scope, message, data, timestamp: new Date().toISOString() };
    const logs = readLogs();
    logs.push(entry);
    writeLogs(logs);
    // emit event for monitoring UI
    window.dispatchEvent(new CustomEvent('syncLog', { detail: entry }));
    // also console
    const prefix = `[${entry.timestamp}] [${scope}]`;
    if (level === 'error') console.error(prefix, message, data ?? '');
    else if (level === 'warn') console.warn(prefix, message, data ?? '');
    else if (level === 'debug') console.debug(prefix, message, data ?? '');
    else console.log(prefix, message, data ?? '');
  },
  getLogs(): LogEntry[] { return readLogs(); }
};