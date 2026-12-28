export const formatSeconds = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Arredonda para cima, para o zero aparecer só quando o tempo acaba. */
export const formatClock = (ms: number): string => formatSeconds(Math.ceil(ms / 1000));
