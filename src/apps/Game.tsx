import { useState } from "react";
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
export default function Game() {
  const [cells, setCells] = useState<string[]>(Array(9).fill(""));
  const win = lines.find(
    ([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[b] === cells[c],
  );
  const turn = cells.filter(Boolean).length % 2 ? "O" : "X";
  return (
    <div
      className={`
        flex h-full min-h-[190px] flex-col items-center justify-center gap-3 bg-linear-to-br
        from-[#67459c]/65 to-[#192347]/80 text-white light:bg-[#302650] short:min-h-[155px]
        short:gap-1
      `}
    >
      <strong aria-live="polite">
        {win
          ? cells[win[0]] + " wins!"
          : cells.every(Boolean)
            ? "Draw"
            : turn + " to play"}
      </strong>
      <div className="grid aspect-square w-[min(76cqw,280px,100cqh-100px)] min-w-24 grid-cols-3 grid-rows-3 gap-1.5 [&_button]:rounded-xl [&_button]:text-[min(42px,16cqh)]">
        {cells.map((v, i) => (
          <button
            key={i}
            aria-label={"Square " + (i + 1) + " " + v}
            disabled={!!win || !!v}
            className={win?.includes(i) ? "bg-teal-700" : "bg-white/15"}
            onClick={() => setCells(cells.map((c, j) => (j === i ? turn : c)))}
          >
            {v}
          </button>
        ))}
      </div>
      <button className="pill" onClick={() => setCells(Array(9).fill(""))}>
        New game
      </button>
    </div>
  );
}
