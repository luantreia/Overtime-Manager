/** uid del usuario logueado, leído del access token. Los lobbies identifican a cada persona por uid. */
export function getUserUidDelToken(): string | null {
  const token = localStorage.getItem('overtime_token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.uid || payload.userId || payload.sub || null;
  } catch {
    return null;
  }
}
