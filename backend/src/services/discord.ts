const API = "https://discord.com/api";

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
}

export function authorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env("DISCORD_CLIENT_ID"),
    redirect_uri: env("DISCORD_REDIRECT_URI"),
    response_type: "code",
    scope: "identify",
    state,
  });
  return `https://discord.com/oauth2/authorize?${params}`;
}

export async function fetchDiscordUser(code: string) {
  const tokenResponse = await fetch(`${API}/oauth2/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: env("DISCORD_CLIENT_ID"),
      client_secret: env("DISCORD_CLIENT_SECRET"),
      redirect_uri: env("DISCORD_REDIRECT_URI"),
      grant_type: "authorization_code",
      code,
    }),
  });
  if (!tokenResponse.ok) return undefined;
  const { access_token } = (await tokenResponse.json()) as { access_token: string };

  const userResponse = await fetch(`${API}/users/@me`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!userResponse.ok) return undefined;
  return (await userResponse.json()) as { id: string; username: string };
}
