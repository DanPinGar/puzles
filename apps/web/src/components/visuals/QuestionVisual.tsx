'use client';

import React from 'react';
import type {
  Grid2x2,
  GridSymbol,
  MatrixCellSpec,
  OptionVisualPayload,
  PolyominoSpec,
  PromptVisualPayload,
  VectorFigureSpec,
} from '@psico/engine';

// ============================================================================
// Shared Geometric Primitive Helpers
// ============================================================================
function renderGridSymbol(sym: GridSymbol, cx: number, cy: number, r: number, key: string) {
  const fill = sym.fill === 'solid' ? '#0f172a' : '#ffffff';
  const stroke = '#0f172a';
  const strokeWidth = 2.2;

  switch (sym.shape) {
    case 'circle':
      return <circle key={key} cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
    case 'square':
      return (
        <rect
          key={key}
          x={cx - r}
          y={cy - r}
          width={r * 2}
          height={r * 2}
          rx={1.5}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'triangle': {
      const pts = `${cx},${cy - r} ${cx + r * 1.05},${cy + r * 0.9} ${cx - r * 1.05},${cy + r * 0.9}`;
      return <polygon key={key} points={pts} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    }
    case 'diamond': {
      const pts = `${cx},${cy - r * 1.1} ${cx + r * 1.1},${cy} ${cx},${cy + r * 1.1} ${cx - r * 1.1},${cy}`;
      return <polygon key={key} points={pts} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    }
  }
}

export function Grid2x2Box({ grid, size = 76 }: { grid: Grid2x2; size?: number }) {
  const coords: Array<[number, number]> = [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="92" height="92" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="2" />
      {grid.map((sym, idx) => renderGridSymbol(sym, coords[idx]![0], coords[idx]![1], 13, `g-${idx}`))}
    </svg>
  );
}

// ============================================================================
// Domino SVG (Standard 0..6 pip positions)
// ============================================================================
const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  0: [],
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function DominoTileSvg({
  top,
  bottom,
  isUnknown = false,
  height = 88,
}: {
  top?: number;
  bottom?: number;
  isUnknown?: boolean;
  height?: number;
}) {
  const width = Math.round(height * 0.56);
  const topPips = top !== undefined ? PIP_POSITIONS[top] ?? [] : [];
  const bottomPips = bottom !== undefined ? PIP_POSITIONS[bottom] ?? [] : [];

  return (
    <svg viewBox="0 0 100 180" width={width} height={height} className="shrink-0" aria-hidden="true">
      <rect x="5" y="5" width="90" height="170" rx="8" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
      <line x1="14" y1="90" x2="86" y2="90" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
      {isUnknown ? (
        <>
          <text x="50" y="62" textAnchor="middle" fontSize="42" fontWeight="700" fill="#1e3a8a">
            ?
          </text>
          <text x="50" y="148" textAnchor="middle" fontSize="42" fontWeight="700" fill="#1e3a8a">
            ?
          </text>
        </>
      ) : (
        <>
          <g transform="translate(0, 6) scale(1, 0.82)">
            {topPips.map(([cx, cy], idx) => (
              <circle key={`t-${idx}`} cx={cx} cy={cy} r={8.5} fill="#0f172a" />
            ))}
          </g>
          <g transform="translate(0, 94) scale(1, 0.82)">
            {bottomPips.map(([cx, cy], idx) => (
              <circle key={`b-${idx}`} cx={cx} cy={cy} r={8.5} fill="#0f172a" />
            ))}
          </g>
        </>
      )}
    </svg>
  );
}

// ============================================================================
// Matrix 3x3 Cell SVG
// ============================================================================
export function MatrixCellSvg({ cell, size = 72 }: { cell: MatrixCellSpec; size?: number }) {
  const positions: Record<1 | 2 | 3, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [
      [33, 50],
      [67, 50],
    ],
    3: [
      [50, 29],
      [30, 68],
      [70, 68],
    ],
  };
  const r = cell.count === 1 ? 22 : cell.count === 2 ? 14 : 12;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" aria-hidden="true">
      <rect x="3" y="3" width="94" height="94" rx="6" fill="#ffffff" stroke="#334155" strokeWidth="2.2" />
      <g transform={`rotate(${cell.rotation} 50 50)`}>
        {positions[cell.count].map(([cx, cy], idx) =>
          renderGridSymbol({ shape: cell.shape, fill: cell.fill }, cx, cy, r, `mc-${idx}`),
        )}
        {cell.hasDot && <circle cx="50" cy="20" r="5" fill="#0f766e" />}
      </g>
    </svg>
  );
}

// ============================================================================
// Identical Figures Vector Templates (4 chiral asymmetric templates)
// ============================================================================
function VectorFigureSvg({ spec, indexLabel }: { spec: VectorFigureSpec; indexLabel: number }) {
  const sx = spec.flipX ? -1 : 1;
  const sy = spec.flipY ? -1 : 1;
  const transform = `translate(50 50) rotate(${spec.rotation}) scale(${sx} ${sy}) translate(-50 -50)`;
  const strokeMain = '#0f172a';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-sm font-bold text-slate-700">{indexLabel}</span>
      <svg viewBox="0 0 100 100" className="h-24 w-24 sm:h-28 sm:w-28" aria-label={`Figura ${indexLabel}`}>
        <rect x="3" y="3" width="94" height="94" rx="6" fill="#ffffff" stroke="#334155" strokeWidth="2" />
        <g transform={transform} stroke={strokeMain} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {spec.template === 's_curve_nodes' && (
            <>
              {/* Inspired by Q21: S-curve connecting plain circle and double-ringed slashed circle */}
              <path d="M 32 28 C 22 60, 52 38, 66 72" />
              <circle cx="32" cy="28" r="10" fill="#ffffff" />
              {spec.accentVariant === 1 && <circle cx="32" cy="28" r="3.5" fill={strokeMain} />}
              <circle cx="66" cy="72" r="13" fill="#ffffff" />
              <circle cx="66" cy="72" r="8" fill="#ffffff" />
              <line x1="57" y1="63" x2="75" y2="81" />
              {spec.accentVariant === 2 && <rect x="64" y="20" width="12" height="12" fill={strokeMain} />}
            </>
          )}
          {spec.template === 'arrow_flag' && (
            <>
              <path d="M 24 76 L 24 24 L 64 24 L 54 38 L 68 50 L 24 50" fill={spec.accentVariant === 1 ? '#e2e8f0' : '#ffffff'} />
              <circle cx="72" cy="72" r="10" fill={strokeMain} />
              <line x1="24" y1="76" x2="52" y2="76" />
              {spec.accentVariant === 2 && <circle cx="38" cy="37" r="4" fill={strokeMain} />}
            </>
          )}
          {spec.template === 'l_bracket_dots' && (
            <>
              <path d="M 28 22 L 28 74 L 76 74" strokeWidth="3.5" />
              <path d="M 28 48 L 58 48 L 58 26" />
              <circle cx="58" cy="26" r="8" fill="#ffffff" />
              <rect x="68" y="66" width="14" height="14" fill={strokeMain} />
              <circle cx="42" cy="62" r="4" fill={strokeMain} />
              {spec.accentVariant === 1 && <line x1="52" y1="20" x2="64" y2="32" />}
            </>
          )}
          {spec.template === 'hook_rings' && (
            <>
              <path d="M 26 70 Q 26 26 62 26 L 74 42" strokeWidth="3" />
              <circle cx="26" cy="70" r="11" fill="#ffffff" />
              <circle cx="26" cy="70" r="4" fill={strokeMain} />
              <polygon points="74,34 84,50 64,50" fill={spec.accentVariant === 0 ? strokeMain : '#ffffff'} />
              <line x1="48" y1="54" x2="76" y2="76" />
              <circle cx="76" cy="76" r="6" fill="#ffffff" />
            </>
          )}
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// Polyomino SVG (Rotated Figure)
// ============================================================================
export function PolyominoSvg({ spec, size = 84 }: { spec: PolyominoSpec; size?: number }) {
  const maxX = Math.max(...spec.cells.map(([x]) => x));
  const maxY = Math.max(...spec.cells.map(([, y]) => y));
  const cellSize = 18;
  const totalW = (maxX + 1) * cellSize;
  const totalH = (maxY + 1) * cellSize;
  const offX = (100 - totalW) / 2;
  const offY = (100 - totalH) / 2;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" aria-hidden="true">
      <rect x="3" y="3" width="94" height="94" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      {spec.cells.map(([x, y], idx) => {
        const isMarker = x === spec.marker[0] && y === spec.marker[1];
        const isDot = spec.dot && x === spec.dot[0] && y === spec.dot[1];
        const rx = offX + x * cellSize;
        const ry = offY + y * cellSize;
        return (
          <g key={`c-${idx}`}>
            <rect
              x={rx}
              y={ry}
              width={cellSize}
              height={cellSize}
              fill={isMarker ? '#0f766e' : '#e2e8f0'}
              stroke="#0f172a"
              strokeWidth="2"
            />
            {isDot && <circle cx={rx + cellSize / 2} cy={ry + cellSize / 2} r={4} fill="#0f172a" />}
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================================
// 3D Isometric Cube Stack SVG
// ============================================================================
function CubeStackSvg({ heights }: { heights: number[][] }) {
  const rows = heights.length;
  const cols = heights[0]?.length ?? 0;
  const tileW = 24;
  const tileH = 13;
  const cubeH = 20;

  const cubes: Array<{ r: number; c: number; z: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = heights[r]?.[c] ?? 0;
      for (let z = 0; z < h; z++) {
        cubes.push({ r, c, z });
      }
    }
  }
  // Painter's algorithm: back-to-front, bottom-to-top
  cubes.sort((a, b) => a.r + a.c - (b.r + b.c) || a.z - b.z);

  const originX = 140;
  const originY = 128;

  return (
    <svg viewBox="0 0 280 215" className="mx-auto h-52 w-full max-w-[300px]" aria-label="Pila de cubos tridimensional">
      {cubes.map(({ r, c, z }, idx) => {
        const x = originX + (c - r) * tileW;
        const y = originY + (c + r) * tileH - z * cubeH;

        const topPts = `${x},${y - cubeH} ${x + tileW},${y - cubeH + tileH} ${x},${y - cubeH + tileH * 2} ${x - tileW},${y - cubeH + tileH}`;
        const leftPts = `${x - tileW},${y - cubeH + tileH} ${x},${y - cubeH + tileH * 2} ${x},${y + tileH * 2} ${x - tileW},${y + tileH}`;
        const rightPts = `${x + tileW},${y - cubeH + tileH} ${x},${y - cubeH + tileH * 2} ${x},${y + tileH * 2} ${x + tileW},${y + tileH}`;

        return (
          <g key={`cube-${idx}`} stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round">
            <polygon points={topPts} fill="#f8fafc" />
            <polygon points={leftPts} fill="#cbd5e1" />
            <polygon points={rightPts} fill="#64748b" />
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================================
// Main Prompt Visual Dispatcher
// ============================================================================
export function QuestionVisual({ visual }: { visual: PromptVisualPayload }) {
  switch (visual.kind) {
    case 'clock_series':
      return (
        <div className="my-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {visual.clocks.map((time, idx) => (
            <div
              key={`clk-${idx}`}
              className="flex h-14 min-w-[82px] items-center justify-center rounded-xl border-2 border-slate-800 bg-slate-900 px-3 font-mono text-lg font-bold tracking-wider text-emerald-400 shadow-inner sm:h-16 sm:min-w-[94px] sm:text-xl"
            >
              {time}
            </div>
          ))}
          <div className="flex h-14 min-w-[82px] items-center justify-center rounded-xl border-2 border-dashed border-blue-700 bg-blue-50 px-3 font-mono text-xl font-bold text-blue-900 sm:h-16 sm:min-w-[94px]">
            ¿?
          </div>
        </div>
      );

    case 'domino_series':
      return (
        <div className="my-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
          {visual.tiles.map(([top, bottom], idx) => (
            <DominoTileSvg key={`dom-${idx}`} top={top} bottom={bottom} height={92} />
          ))}
          <DominoTileSvg isUnknown height={92} />
        </div>
      );

    case 'grid_2x2_series':
      return (
        <div className="my-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
          {visual.grids.map((g, idx) => (
            <Grid2x2Box key={`g2-${idx}`} grid={g} size={78} />
          ))}
          <div className="flex h-[78px] w-[78px] items-center justify-center rounded border-2 border-dashed border-blue-700 bg-blue-50 text-3xl font-bold text-blue-900">
            ?
          </div>
        </div>
      );

    case 'matrix_3x3':
      return (
        <div className="my-4 inline-grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-2.5">
          {visual.cells.map((cell, idx) =>
            cell ? (
              <MatrixCellSvg key={`m3-${idx}`} cell={cell} size={74} />
            ) : (
              <div
                key={`m3-${idx}`}
                className="flex h-[74px] w-[74px] items-center justify-center rounded-md border-2 border-dashed border-blue-700 bg-blue-50 text-2xl font-bold text-blue-900"
              >
                ?
              </div>
            ),
          )}
        </div>
      );

    case 'identical_figures':
      return (
        <div className="my-4 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-4">
          {visual.figures.map((fig, idx) => (
            <VectorFigureSvg key={`vf-${idx}`} spec={fig} indexLabel={idx + 1} />
          ))}
        </div>
      );

    case 'rotated_figure_prompt':
      return (
        <div className="my-4 flex flex-col items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Figura modelo</span>
          <PolyominoSvg spec={visual.target} size={112} />
        </div>
      );

    case 'cube_stack':
      return (
        <div className="my-3 rounded-xl border border-slate-200 bg-white p-3">
          <CubeStackSvg heights={visual.heights} />
        </div>
      );
  }
}

// ============================================================================
// Main Option Visual Dispatcher
// ============================================================================
export function OptionVisual({ visual }: { visual: OptionVisualPayload }) {
  switch (visual.kind) {
    case 'domino_tile':
      return <DominoTileSvg top={visual.top} bottom={visual.bottom} height={80} />;
    case 'grid_2x2':
      return <Grid2x2Box grid={visual.grid} size={82} />;
    case 'matrix_cell':
      return <MatrixCellSvg cell={visual.cell} size={74} />;
    case 'rotated_figure_option':
      return <PolyominoSvg spec={visual.figure} size={82} />;
  }
}
