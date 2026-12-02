// Tur tanımları: çarpan + renk birlikte tutulur.
// Renk = turun "bahis" değerini kodlar (çarpan büyüdükçe renk ısınır).
export const ROUNDS = {
  group: { id: "group", label: "Grup", short: "GRUP", multiplier: 1, color: "#22D3EE" },
  r32: { id: "r32", label: "Son 32", short: "SON 32", multiplier: 1, color: "#A3E635" },
  r16: { id: "r16", label: "Son 16", short: "SON 16", multiplier: 1.5, color: "#FACC15" },
  qf: { id: "qf", label: "Çeyrek Final", short: "ÇEYREK", multiplier: 2, color: "#FB923C" },
  sf: { id: "sf", label: "Yarı Final", short: "YARI", multiplier: 3, color: "#F472B6" },
  third: { id: "third", label: "Üçüncülük", short: "3.LÜK", multiplier: 3, color: "#CD7F32" },
  final: { id: "final", label: "FİNAL", short: "FİNAL", multiplier: 4, color: "#C084FC" },
};

export const ROUND_LIST = Object.values(ROUNDS);

export const ROUND_MULTIPLIERS = Object.fromEntries(
  ROUND_LIST.map((r) => [r.id, r.multiplier])
);

export function getRound(id) {
  return ROUNDS[id] || ROUNDS.group;
}
