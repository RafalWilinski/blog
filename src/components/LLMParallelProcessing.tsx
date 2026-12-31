import React, { useId, useMemo, useRef, useState } from "react";

interface Point {
	efficiency: number;
	speedup: number;
	subschemas: number;
	totalCost: number;
}

const MAX_N = 16;

const SPEEDUP_SERIES = {
	color: "var(--chart-1, #006d5b)",
	dash: undefined,
	key: "speedup" as const,
	label: "Speedup (left axis)",
	short: "Speedup",
};
const COST_SERIES = {
	color: "var(--chart-2, #a74213)",
	dash: "7 4",
	key: "totalCost" as const,
	label: "Total Cost (left axis)",
	short: "Total Cost",
};
const EFFICIENCY_SERIES = {
	color: "var(--chart-3, #6041b4)",
	dash: "2.5 3",
	key: "efficiency" as const,
	label: "Efficiency (right axis)",
	short: "Efficiency",
};
const SERIES = [SPEEDUP_SERIES, COST_SERIES, EFFICIENCY_SERIES];

const LLMParallelProcessing: React.FC = () => {
	const [baseCost, setBaseCost] = useState<number>(1);
	const [schemaCost, setSchemaCost] = useState<number>(1);
	const [selectedN, setSelectedN] = useState<number>(4);
	const [dragging, setDragging] = useState<boolean>(false);
	const svgRef = useRef<SVGSVGElement | null>(null);
	const baseId = useId();
	const schemaId = useId();

	// Compute synchronously so there is no empty initial render or layout shift.
	const data = useMemo<Point[]>(() => {
		const pts: Point[] = [];
		for (let n = 1; n <= MAX_N; n++) {
			const totalCost = baseCost + schemaCost * n;
			const speedup = (baseCost + schemaCost) / (baseCost + schemaCost / n);
			const efficiency = speedup / totalCost;
			pts.push({ efficiency, speedup, subschemas: n, totalCost });
		}
		return pts;
	}, [baseCost, schemaCost]);

	const W = 680;
	const H = 310;
	const pad = { bottom: 42, left: 52, right: 56, top: 22 };
	const plotW = W - pad.left - pad.right;
	const plotH = H - pad.top - pad.bottom;

	const maxLeft = useMemo(
		() => Math.max(2, ...data.map((d) => Math.max(d.speedup, d.totalCost))) * 1.08,
		[data],
	);
	const maxRight = useMemo(
		() => Math.max(0.2, ...data.map((d) => d.efficiency)) * 1.15,
		[data],
	);

	const xOf = (n: number) => pad.left + ((n - 1) / (MAX_N - 1)) * plotW;
	const yLeft = (v: number) => pad.top + plotH - (v / maxLeft) * plotH;
	const yRight = (v: number) => pad.top + plotH - (v / maxRight) * plotH;

	const linePath = (getter: (p: Point) => number, yScale: (v: number) => number) =>
		data.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.subschemas).toFixed(1)} ${yScale(getter(p)).toFixed(1)}`).join(" ");

	const pickFromPointer = (clientX: number) => {
		const svg = svgRef.current;
		if (!svg) return;
		const rect = svg.getBoundingClientRect();
		const svgX = ((clientX - rect.left) / rect.width) * W;
		const frac = Math.max(0, Math.min(1, (svgX - pad.left) / plotW));
		const n = Math.max(1, Math.min(MAX_N, Math.round(1 + frac * (MAX_N - 1))));
		setSelectedN(n);
	};

	const active = data[selectedN - 1] ?? {
		efficiency: 0,
		speedup: 1,
		subschemas: 1,
		totalCost: baseCost + schemaCost,
	};
	const leftTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxLeft * t);
	const rightTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxRight * t);
	const xTicks = [1, 4, 8, 12, 16];

	const ariaSummary = `Parallel subschemas chart (base cost ${baseCost.toFixed(1)}, schema complexity ${schemaCost.toFixed(1)}). At ${String(active.subschemas)} subschemas: speedup ${active.speedup.toFixed(2)}x, total cost ${active.totalCost.toFixed(2)}, efficiency ${active.efficiency.toFixed(3)}.`;

	return (
		<figure className="not-prose my-8 font-mono text-[13px] leading-snug text-[var(--ink,currentColor)]">
			<div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--ink,currentColor)] pt-2">
				<span className="font-medium">Parallel subschemas: speedup vs. cost</span>
				<span aria-live="polite" className="text-xs tabular-nums text-[var(--dim,#626262)]">
					n = {active.subschemas} · {active.speedup.toFixed(2)}× speedup · cost{" "}
					{active.totalCost.toFixed(1)} · eff {active.efficiency.toFixed(2)}
				</span>
			</div>

			{/* Visual chart with fixed aspect ratio (zero CLS) and pan-y so vertical scroll is never trapped. */}
			<div
				className="w-full border border-[var(--rule,#d8d8d8)] bg-[var(--paper,transparent)] p-2"
				style={{ aspectRatio: `${String(W)} / ${String(H)}` }}
			>
				<svg
					aria-label={ariaSummary}
					className="block h-full w-full select-none"
					onPointerCancel={(e) => {
						if (dragging) {
							setDragging(false);
							if (e.currentTarget.hasPointerCapture(e.pointerId)) {
								e.currentTarget.releasePointerCapture(e.pointerId);
							}
						}
					}}
					onPointerDown={(e) => {
						setDragging(true);
						try {
							e.currentTarget.setPointerCapture(e.pointerId);
						} catch {
							// Ignore synthetic events without active pointer id.
						}
						pickFromPointer(e.clientX);
					}}
					onPointerMove={(e) => {
						if (dragging || e.pointerType === "mouse") {
							pickFromPointer(e.clientX);
						}
					}}
					onPointerUp={(e) => {
						if (dragging) {
							setDragging(false);
							if (e.currentTarget.hasPointerCapture(e.pointerId)) {
								e.currentTarget.releasePointerCapture(e.pointerId);
							}
						}
					}}
					ref={svgRef}
					role="img"
					style={{ cursor: dragging ? "grabbing" : "ew-resize", touchAction: "pan-y" }}
					viewBox={`0 0 ${String(W)} ${String(H)}`}
				>
					{/* Horizontal gridlines + left/right Y axes */}
					{leftTicks.map((val, idx) => {
						const y = yLeft(val);
						const rVal = rightTicks[idx] ?? 0;
						return (
							<g key={idx}>
								<line
									stroke="var(--rule, #d8d8d8)"
									strokeDasharray={idx === 0 ? undefined : "3 3"}
									x1={pad.left}
									x2={W - pad.right}
									y1={y}
									y2={y}
								/>
								<text
									dominantBaseline="middle"
									fill="var(--dim, #626262)"
									fontSize="10.5"
									textAnchor="end"
									x={pad.left - 8}
									y={y}
								>
									{val < 10 ? val.toFixed(1) : Math.round(val)}
								</text>
								<text
									dominantBaseline="middle"
									fill="var(--dim, #626262)"
									fontSize="10.5"
									textAnchor="start"
									x={W - pad.right + 8}
									y={y}
								>
									{rVal.toFixed(2)}
								</text>
							</g>
						);
					})}

					{/* Axis captions */}
					<text fill="var(--dim, #626262)" fontSize="10.5" textAnchor="start" x={pad.left} y={13}>
						Speedup / Total Cost
					</text>
					<text
						fill="var(--dim, #626262)"
						fontSize="10.5"
						textAnchor="end"
						x={W - pad.right}
						y={13}
					>
						Efficiency
					</text>

					{/* X ticks */}
					{xTicks.map((n) => {
						const x = xOf(n);
						return (
							<g key={n}>
								<line stroke="var(--dim, #626262)" x1={x} x2={x} y1={H - pad.bottom} y2={H - pad.bottom + 4} />
								<text
									fill="var(--dim, #626262)"
									fontSize="10.5"
									textAnchor="middle"
									x={x}
									y={H - pad.bottom + 17}
								>
									{n}
								</text>
							</g>
						);
					})}
					<text
						fill="var(--dim, #626262)"
						fontSize="10.5"
						textAnchor="middle"
						x={pad.left + plotW / 2}
						y={H - 6}
					>
						Number of Subschemas (drag or hover to inspect)
					</text>

					{/* Vertical inspection guide */}
					<line
						stroke="var(--ink, currentColor)"
						strokeDasharray="2 2"
						strokeOpacity="0.55"
						x1={xOf(active.subschemas)}
						x2={xOf(active.subschemas)}
						y1={pad.top}
						y2={H - pad.bottom}
					/>

					{/* Data lines with distinct stroke-dasharray patterns for color-blind clarity */}
					<path
						d={linePath((p) => p.speedup, yLeft)}
						fill="none"
						stroke={SPEEDUP_SERIES.color}
						strokeWidth="2.2"
					/>
					<path
						d={linePath((p) => p.totalCost, yLeft)}
						fill="none"
						stroke={COST_SERIES.color}
						strokeDasharray={COST_SERIES.dash}
						strokeWidth="2.2"
					/>
					<path
						d={linePath((p) => p.efficiency, yRight)}
						fill="none"
						stroke={EFFICIENCY_SERIES.color}
						strokeDasharray={EFFICIENCY_SERIES.dash}
						strokeWidth="2.2"
					/>

					{/* Highlighted points at selected n */}
					<circle
						cx={xOf(active.subschemas)}
						cy={yLeft(active.speedup)}
						fill={SPEEDUP_SERIES.color}
						r={4}
						stroke="var(--paper, #ffffff)"
						strokeWidth={1.5}
					/>
					<circle
						cx={xOf(active.subschemas)}
						cy={yLeft(active.totalCost)}
						fill={COST_SERIES.color}
						r={4}
						stroke="var(--paper, #ffffff)"
						strokeWidth={1.5}
					/>
					<circle
						cx={xOf(active.subschemas)}
						cy={yRight(active.efficiency)}
						fill={EFFICIENCY_SERIES.color}
						r={4}
						stroke="var(--paper, #ffffff)"
						strokeWidth={1.5}
					/>
				</svg>
			</div>

			{/* Legend with matching line patterns */}
			<div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--dim,#626262)]">
				{SERIES.map((s) => (
					<span className="inline-flex items-center gap-2" key={s.key}>
						<svg aria-hidden="true" height="8" width="22">
							<line
								stroke={s.color}
								strokeDasharray={s.dash}
								strokeWidth="2.2"
								x1="0"
								x2="22"
								y1="4"
								y2="4"
							/>
						</svg>
						<span className="text-[var(--ink,currentColor)]">{s.label}</span>
					</span>
				))}
			</div>

			{/* Controls placed below the visual so mobile users don't obscure the chart while dragging. */}
			<div className="mt-4 grid gap-4 sm:grid-cols-2">
				<div>
					<div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
						<label className="font-medium text-[var(--ink,currentColor)]" htmlFor={baseId}>
							Base Cost (fixed overhead)
						</label>
						<output className="tabular-nums text-[var(--dim,#626262)]" htmlFor={baseId}>
							{baseCost.toFixed(1)}
						</output>
					</div>
					<input
						className="h-8 w-full cursor-pointer accent-[var(--ink,currentColor)]"
						id={baseId}
						max={5}
						min={0.1}
						onChange={(e) => {
							setBaseCost(parseFloat(e.target.value));
						}}
						step={0.1}
						style={{ touchAction: "pan-y" }}
						type="range"
						value={baseCost}
					/>
					<p className="mt-1 text-xs text-[var(--dim,#626262)]">
						Non-reducible overhead applied to every request regardless of parallelization.
					</p>
				</div>

				<div>
					<div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
						<label className="font-medium text-[var(--ink,currentColor)]" htmlFor={schemaId}>
							Schema Complexity Factor
						</label>
						<output className="tabular-nums text-[var(--dim,#626262)]" htmlFor={schemaId}>
							{schemaCost.toFixed(1)}
						</output>
					</div>
					<input
						className="h-8 w-full cursor-pointer accent-[var(--ink,currentColor)]"
						id={schemaId}
						max={5}
						min={0.1}
						onChange={(e) => {
							setSchemaCost(parseFloat(e.target.value));
						}}
						step={0.1}
						style={{ touchAction: "pan-y" }}
						type="range"
						value={schemaCost}
					/>
					<p className="mt-1 text-xs text-[var(--dim,#626262)]">
						Higher complexity takes longer per request and benefits more from splitting.
					</p>
				</div>
			</div>

			<figcaption className="mt-3 text-xs text-[var(--dim,#626262)]">
				This graph illustrates LLM parallel processing with subschemas. Adjust the sliders below or
				drag across the chart to inspect how fixed overhead and schema complexity affect speedup,
				total cost, and efficiency.
			</figcaption>
		</figure>
	);
};

export default LLMParallelProcessing;
