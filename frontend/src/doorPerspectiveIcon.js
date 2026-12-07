const doorFramePath = 'M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10';
const openDoorPath = 'M10 5.5 15.5 7.7v8.6L10 18.5z';
const doorHandlePath = 'M12.2 12h.7';

const arrowPaths = {
  login: 'M22 12h-6.5m0 0 3-3m-3 3 3 3',
  logout: 'M15.5 12H22m0 0-3-3m3 3-3 3',
};

export function doorPerspectiveIcon(direction = 'login', extraClass = '') {
  const arrowPath = arrowPaths[direction] || arrowPaths.login;
  const className = ['auth-door-icon', extraClass].filter(Boolean).join(' ');

  return `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${doorFramePath}"/><path d="${openDoorPath}"/><path d="${doorHandlePath}"/><path d="${arrowPath}"/></svg>`;
}
