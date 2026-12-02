export const TEAM_HOME = '/team';

export function isTeamRoute(path: string) {
  return path === TEAM_HOME || path.startsWith(TEAM_HOME + '/');
}

export function teamHref(path: string) {
  return path === '/' || path === '/tools' ? TEAM_HOME : TEAM_HOME + path;
}
