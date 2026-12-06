async function request(path) {
  const res = await fetch(path, { headers: { Accept: 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export const api = {
  gamesForUser: (userId, mode) => request(`/api/games?userId=${encodeURIComponent(userId)}${mode ? `&mode=${mode}` : ''}`),
  gamesForRoom: (code, mode) => request(`/api/games?roomCode=${encodeURIComponent(code)}${mode ? `&mode=${mode}` : ''}`),
  game: (id) => request(`/api/games/${encodeURIComponent(id)}`),
  room: (code) => request(`/api/rooms/${encodeURIComponent(code)}`),
};
