/** Player 1 is whoever created the Couple Room; Player 2 is their partner. */
export function couplePair(players, creatorId) {
  const one = players.find((p) => p.id === creatorId) || players[0] || null;
  const two = players.find((p) => p.id !== one?.id) || null;
  return [one, two];
}
