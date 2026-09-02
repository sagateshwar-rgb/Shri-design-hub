import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { GridFour, Fire } from "@phosphor-icons/react";
import { API } from "@/lib/constants";

/**
 * 5 categories × 7 Pune locations grid.
 * - Ripe cells (0 campaigns) glow gold and are clickable.
 * - Covered cells fade to muted grey.
 */
export default function CampaignHeatmap({ onPick }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios.get(`${API}/heatmap?days=30`).then(({ data }) => setData(data)).catch(() => {});
  }, []);

  const ripeCount = useMemo(() => {
    if (!data) return 0;
    let n = 0;
    for (const c of data.categories) {
      for (const l of data.locations) {
        if ((data.matrix[c]?.[l]?.count || 0) === 0) n++;
      }
    }
    return n;
  }, [data]);

  if (!data) {
    return (
      <div className="rounded-lg border border-[#2A2A2A] bg-[#0f0f0f] p-6 h-40 shimmer" />
    );
  }

  return (
    <div
      className="rounded-lg border border-[#2A2A2A] bg-[#0f0f0f] p-5"
      data-testid="campaign-heatmap"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <GridFour size={16} weight="fill" className="text-[#D4AF37]" />
          <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">
            Category × Pune Coverage
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#D4AF37]">
          <Fire size={12} weight="fill" />
          {ripeCount} ripe combos
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr>
              <th className="text-left text-[#7a7a7a] uppercase tracking-[0.16em] pb-2 pr-3">
                Category
              </th>
              {data.locations.map((l) => (
                <th
                  key={l}
                  className="text-[9px] text-[#7a7a7a] uppercase tracking-[0.14em] pb-2 px-1 text-center whitespace-nowrap"
                >
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.categories.map((c) => (
              <tr key={c}>
                <td className="text-[#F5F5F5] py-1.5 pr-3 whitespace-nowrap">
                  {c.replace(/^Space-Saving /, "").replace(/^Anti-Scratch /, "")}
                </td>
                {data.locations.map((l) => {
                  const cell = data.matrix[c]?.[l] || { count: 0, recent: 0 };
                  const n = cell.count;
                  let style, tone, testid;
                  if (n === 0) {
                    tone = "ripe";
                    style =
                      "border-[#D4AF37] bg-[#141005] text-[#D4AF37] hover:bg-[#1c1608]";
                  } else if (n <= 2) {
                    tone = "covered";
                    style =
                      "border-[#3a2a10] bg-[#231a08] text-[#F0C84B] hover:bg-[#2a1e0a]";
                  } else {
                    tone = "saturated";
                    style =
                      "border-[#2A2A2A] bg-[#141414] text-[#7a7a7a] hover:bg-[#191919]";
                  }
                  testid = `heat-cell-${c.replace(/\s+/g, "-").toLowerCase()}-${l
                    .replace(/\s+/g, "-")
                    .toLowerCase()}`;
                  return (
                    <td key={l} className="px-1 py-1 text-center">
                      <button
                        type="button"
                        onClick={() => onPick?.(c, l)}
                        data-testid={testid}
                        title={`${c} · ${l} — ${
                          n === 0 ? "ripe for a fresh campaign" : `${n} campaign(s)`
                        }`}
                        className={`w-full min-w-[36px] h-8 rounded border ${style} transition-colors font-semibold`}
                      >
                        {n === 0 ? "·" : n}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-4 mt-4 text-[10px] uppercase tracking-[0.16em] text-[#7a7a7a]">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-[#D4AF37] bg-[#141005]" />
          Ripe
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-[#3a2a10] bg-[#231a08]" />
          1–2 covered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-[#2A2A2A] bg-[#141414]" />
          3+ saturated
        </span>
      </div>
    </div>
  );
}
