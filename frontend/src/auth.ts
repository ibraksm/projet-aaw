export interface User {
  id: string;
  username: string;
  role: "ADMIN" | "USER";
}

export async function fetchCurrentUser(): Promise<User | null> {
  const response = await fetch('/api/auth/me');
  return response.ok ? response.json() : null;
}

export function logIn() {
  window.location.href = '/api/auth/discord';
}

export async function logOut() {
  await fetch('/api/auth/logout', { method: 'POST' });
}
