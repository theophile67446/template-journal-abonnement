/* WordPress dashboard widget - Publications activity bar chart, pure SVG */

const CT_GREEN      = "#0A8A43";
const CT_GREEN_DEEP = "#066833";
const BORDER        = "#e5e7eb";
const TEXT_GRAY     = "#646970";  /* WP #646970 */
const TEXT_DARK     = "#1d2327";  /* WP #1d2327 */

const SLOTS    = 7;
const SLOT_W   = 64;
const BAR_W    = 36;
const BAR_OFF  = (SLOT_W - BAR_W) / 2;   // 14
const MAX_H    = 72;
const PAD_TOP  = 22;   // room for count label
const PAD_BOT  = 32;   // room for day + date labels
const SVG_W    = SLOT_W * SLOTS;          // 448
const SVG_H    = PAD_TOP + MAX_H + PAD_BOT; // 126

interface DayData {
  label: string;
  dateShort: string;
  count: number;
  isToday: boolean;
}

export default function PublicationsChart({ days }: { days: DayData[] }) {
  const maxCount  = Math.max(...days.map((d) => d.count), 1);
  const weekTotal = days.reduce((s, d) => s + d.count, 0);

  return (
    /* WP postbox */
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
      {/* .hndle */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-[#1d2327]">Publications - 7 derniers jours</h2>
        <span className="text-xs text-gray-500 tabular-nums">
          {weekTotal} article{weekTotal > 1 ? "s" : ""} cette semaine
        </span>
      </div>

      {/* .inside */}
      <div className="px-4 pt-4 pb-2">
        <svg
          width="100%"
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Graphique publications 7 derniers jours"
          role="img"
        >
          {/* Horizontal grid lines */}
          {[0.33, 0.66, 1].map((r) => {
            const y = PAD_TOP + MAX_H - r * MAX_H;
            return (
              <line key={r}
                x1={0} y1={y} x2={SVG_W} y2={y}
                stroke={BORDER} strokeWidth={0.5}
                strokeDasharray={r < 1 ? "3 3" : "0"}
              />
            );
          })}

          {days.map((day, i) => {
            const barH  = day.count === 0 ? 0 : Math.max(3, Math.round((day.count / maxCount) * MAX_H));
            const barX  = i * SLOT_W + BAR_OFF;
            const barY  = PAD_TOP + MAX_H - barH;
            const cx    = i * SLOT_W + SLOT_W / 2;
            const fill  = day.isToday ? CT_GREEN_DEEP : CT_GREEN;

            return (
              <g key={i}>
                {/* Bar */}
                {barH > 0 && (
                  <rect x={barX} y={barY} width={BAR_W} height={barH}
                    fill={fill} rx={3} ry={3}
                    opacity={day.isToday ? 1 : 0.75}
                  />
                )}
                {/* Zero marker */}
                {barH === 0 && (
                  <rect x={barX} y={PAD_TOP + MAX_H - 2} width={BAR_W} height={2}
                    fill={BORDER} rx={1}
                  />
                )}
                {/* Count label */}
                <text
                  x={cx} y={barY - 5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={day.isToday ? "700" : "400"}
                  fontFamily="-apple-system, system-ui, sans-serif"
                  fill={day.count > 0 ? (day.isToday ? CT_GREEN_DEEP : CT_GREEN) : BORDER}
                >
                  {day.count > 0 ? day.count : "·"}
                </text>
                {/* Day name */}
                <text
                  x={cx} y={PAD_TOP + MAX_H + 14}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={day.isToday ? "700" : "400"}
                  fontFamily="-apple-system, system-ui, sans-serif"
                  fill={day.isToday ? CT_GREEN_DEEP : TEXT_DARK}
                >
                  {day.label}
                </text>
                {/* Date */}
                <text
                  x={cx} y={PAD_TOP + MAX_H + 26}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="-apple-system, system-ui, sans-serif"
                  fill={TEXT_GRAY}
                >
                  {day.dateShort}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
