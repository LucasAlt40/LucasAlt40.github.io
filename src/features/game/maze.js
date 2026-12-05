export const TILE = Object.freeze({ wall: "#", commit: ".", coffee: "*", empty: " ", player: "@", nest: "B" });

export const MAZE = [
  "#####################",
  "#*........#........*#",
  "#.##.####.#.####.##.#",
  "#...................#",
  "#.##.#.#######.#.##.#",
  "#....#....B....#....#",
  "####.####.#.####.####",
  "#.........@.........#",
  "#.##.####.#.####.##.#",
  "#*.#.............#.*#",
  "##.#.#.#######.#.#.##",
  "#....#.........#....#",
  "#.#######.#.#######.#",
  "#...................#",
  "#####################",
];

/**
 * Converte o desenho em dados: o "@" vira o ponto de partida e o "B" o ninho
 * dos bugs (que também tem um commit embaixo).
 */
export function parseMaze(rows = MAZE) {
  const width = rows[0].length;
  if (rows.some((row) => row.length !== width)) throw new Error("Todas as linhas do labirinto precisam ter a mesma largura");

  const tiles = [];
  let start = null;
  let nest = null;
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === TILE.player) start = { x, y };
      if (char === TILE.nest) nest = { x, y };
      tiles.push(char === TILE.player ? TILE.empty : char === TILE.nest ? TILE.commit : char);
    });
  });
  if (!start || !nest) throw new Error("O labirinto precisa de um @ e de um B");

  const collectibles = tiles.filter((tile) => tile === TILE.commit || tile === TILE.coffee).length;
  return { width, height: rows.length, tiles, start, nest, collectibles };
}
