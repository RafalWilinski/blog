import React, { useId, useMemo, useState } from "react";

type SchemaType = "Complex JSON Schema" | "Super Complex JSON Schema" | "Wide JSON Schema";
type MetricType = "cost" | "successRate" | "time";

interface MethodData {
	cost: null | number;
	name: string;
	successRate: number;
	time: null | number;
}

type SchemaData = {
	[key in SchemaType]: MethodData[];
};

const DATA: SchemaData = {
	"Complex JSON Schema": [
		{ cost: 0.168, name: "2024-08-06-tool", successRate: 100, time: 4079.0854 },
		{ cost: 0.0175, name: "mini-json", successRate: 100, time: 5847.6183 },
		{ cost: 0.1528, name: "2024-08-06-strict-json", successRate: 100, time: 5866.22 },
		{ cost: 0.3026, name: "2024-08-06-json", successRate: 100, time: 6314.3933 },
		{ cost: 0.0146, name: "mini-strict-json", successRate: 100, time: 7858.5114 },
		{ cost: null, name: "mini-tool", successRate: 0, time: null },
	],
	"Super Complex JSON Schema": [
		{ cost: 0.3004, name: "2024-08-06-strict-json", successRate: 100, time: 10743.025 },
		{ cost: 0.0393, name: "mini-json", successRate: 100, time: 12884.3888 },
		{ cost: 0.6619, name: "2024-08-06-json", successRate: 100, time: 13041.2693 },
		{ cost: 0.0241, name: "mini-strict-json", successRate: 100, time: 13289.3869 },
		{ cost: null, name: "2024-08-06-tool", successRate: 0, time: null },
		{ cost: null, name: "mini-tool", successRate: 0, time: null },
	],
	"Wide JSON Schema": [
		{ cost: 0.0078, name: "mini-tool", successRate: 100, time: 2943.3405 },
		{ cost: 0.1313, name: "2024-08-06-tool", successRate: 100, time: 3149.5288 },
		{ cost: 0.0115, name: "mini-json", successRate: 100, time: 3603.0182 },
		{ cost: 0.1023, name: "2024-08-06-strict-json", successRate: 100, time: 3852.814 },
		{ cost: 0.1964, name: "2024-08-06-json", successRate: 100, time: 4065.5266 },
		{ cost: 0.006, name: "mini-strict-json", successRate: 100, time: 4530.8732 },
	],
};

const SCHEMAS: SchemaType[] = [
	"Complex JSON Schema",
	"Super Complex JSON Schema",
	"Wide JSON Schema",
];

const METRICS: { key: MetricType; label: string; unit: string }[] = [
	{ key: "time", label: "Time (ms)", unit: "ms" },
	{ key: "cost", label: "Cost ($)", unit: "$" },
	{ key: "successRate", label: "Success Rate (%)", unit: "%" },
];

function formatValue(metric: MetricType, value: null | number): string {
	if (value === null) return "Failed (N/A)";
	if (metric === "time") return `${Math.round(value).toLocaleString("en-US")} ms`;
	if (metric === "cost") return `$${value.toFixed(4)}`;
	return `${String(value)}%`;
}

function niceMax(value: number): number {
	if (value <= 0) return 1;
	const exp = Math.pow(10, Math.floor(Math.log10(value)));
	const frac = value / exp;
	const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
	return nice * exp;
}

const JsonSchemaPerformanceCharts: React.FC = () => {
	const [selectedSchema, setSelectedSchema] = useState<SchemaType>("Complex JSON Schema");
	const [selectedMetric, setSelectedMetric] = useState<MetricType>("time");
	const [activeName, setActiveName] = useState<null | string>(null);
	const schemaSelectId = useId();
	const metricSelectId = useId();

	const rows = DATA[selectedSchema];
	const metricInfo = METRICS.find((m) => m.key === selectedMetric) ?? METRICS[0];
	const metricLabel = metricInfo ? metricInfo.label : "Time (ms)";

	const { bestValue, domainMax, ticks } = useMemo(() => {
		const valid = rows
			.map((r) => r[selectedMetric])
			.filter((v): v is number => v !== null && v > 0);
		const maxRaw = selectedMetric === "successRate" ? 100 : Math.max(0, ...valid);
		const max = selectedMetric === "successRate" ? 100 : niceMax(maxRaw * 1.12);
		const best =
			valid.length === 0
				? null
				: selectedMetric === "successRate"
					? Math.max(...valid)
					: Math.min(...valid);
		return {
			bestValue: best,
			domainMax: max,
			ticks: [0, 0.25, 0.5, 0.75, 1].map((t) => max * t),
		};
	}, [rows, selectedMetric]);

	const activeRow = rows.find((r) => r.name === activeName) ?? null;

	// Fixed SVG coordinate system keeps aspect-ratio locked (zero CLS across selections).
	const W = 680;
	const H = 310;
	const pad = { bottom: 34, left: 174, right: 94, top: 18 };
	const plotW = W - pad.left - pad.right;
	const plotH = H - pad.top - pad.bottom;
	const rowH = plotH / rows.length;
	const barH = Math.min(26, rowH * 0.58);

	const xOf = (v: number) => pad.left + (v / domainMax) * plotW;

	const ariaSummary = `${selectedSchema} — ${metricLabel}. ${rows
		.map((r) => `${r.name}: ${formatValue(selectedMetric, r[selectedMetric])}`)
		.join("; ")}.`;

	return (
		<figure className="not-prose my-8 font-mono text-[13px] leading-snug text-[var(--ink,currentColor)]">
			<div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--ink,currentColor)] pt-2">
				<span className="font-medium">{selectedSchema}</span>
				<span aria-live="polite" className="text-xs text-[var(--dim,#626262)]">
					{activeRow
						? `${activeRow.name}: ${formatValue(selectedMetric, activeRow[selectedMetric])}`
						: metricLabel}
				</span>
			</div>

			{/* Fixed aspect ratio reserves exact height before hydration and prevents layout shift. */}
			<div
				className="w-full border border-[var(--rule,#d8d8d8)] bg-[var(--paper,transparent)] p-2"
				style={{ aspectRatio: `${String(W)} / ${String(H)}` }}
			>
				<svg
					aria-label={ariaSummary}
					className="block h-full w-full select-none"
					role="img"
					viewBox={`0 0 ${String(W)} ${String(H)}`}
				>
					<defs>
						<pattern
							height="6"
							id="llm-json-best-hatch"
							patternTransform="rotate(45)"
							patternUnits="userSpaceOnUse"
							width="6"
						>
							<rect fill="var(--ink, #131313)" height="6" width="6" />
							<line stroke="var(--paper, #ffffff)" strokeOpacity="0.28" strokeWidth="1.5" x1="0" x2="0" y1="0" y2="6" />
						</pattern>
					</defs>

					{/* Gridlines and X ticks */}
					{ticks.map((tick, idx) => {
						const x = xOf(tick);
						const label =
							selectedMetric === "cost"
								? `$${tick.toFixed(tick < 0.1 ? 2 : 1)}`
								: selectedMetric === "successRate"
									? `${String(Math.round(tick))}%`
									: Math.round(tick).toLocaleString("en-US");
						return (
							<g key={idx}>
								<line
									stroke="var(--rule, #d8d8d8)"
									strokeDasharray={idx === 0 ? undefined : "3 3"}
									x1={x}
									x2={x}
									y1={pad.top}
									y2={H - pad.bottom}
								/>
								<text
									fill="var(--dim, #626262)"
									fontSize="11"
									textAnchor="middle"
									x={x}
									y={H - pad.bottom + 18}
								>
									{label}
								</text>
							</g>
						);
					})}

					{/* Bars */}
					{rows.map((row, i) => {
						const val = row[selectedMetric];
						const cy = pad.top + i * rowH + rowH / 2;
						const y = cy - barH / 2;
						const isBest = val !== null && bestValue !== null && val === bestValue;
						const isActive = activeName === row.name;
						const barW = val !== null ? Math.max(val > 0 ? 3 : 0, xOf(val) - pad.left) : 0;

						return (
							<g
								aria-label={`${row.name}: ${formatValue(selectedMetric, val)}${isBest ? " (best)" : ""}`}
								className="cursor-pointer outline-none"
								key={row.name}
								onBlur={() => {
									setActiveName((cur) => (cur === row.name ? null : cur));
								}}
								onFocus={() => {
									setActiveName(row.name);
								}}
								onPointerEnter={() => {
									setActiveName(row.name);
								}}
								onPointerLeave={() => {
									setActiveName((cur) => (cur === row.name ? null : cur));
								}}
								tabIndex={0}
							>
								{/* Row hover/focus backdrop */}
								<rect
									fill="var(--rule, #d8d8d8)"
									fillOpacity={isActive ? 0.35 : 0}
									height={rowH - 2}
									rx={2}
									width={W - 8}
									x={4}
									y={pad.top + i * rowH + 1}
								/>

								<text
									dominantBaseline="middle"
									fill="var(--ink, currentColor)"
									fontSize="11.5"
									fontWeight={isBest || isActive ? 600 : 400}
									textAnchor="end"
									x={pad.left - 10}
									y={cy}
								>
									{row.name}
								</text>

								{val !== null ? (
									<>
										<rect
											fill={isBest ? "url(#llm-json-best-hatch)" : "var(--dim, #626262)"}
											fillOpacity={isBest ? 1 : isActive ? 0.92 : 0.72}
											height={barH}
											rx={2}
											stroke={isActive ? "var(--ink, currentColor)" : "none"}
											strokeWidth={1.5}
											width={barW}
											x={pad.left}
											y={y}
										/>
										<text
											dominantBaseline="middle"
											fill="var(--ink, currentColor)"
											fontSize="11"
											fontWeight={isBest ? 600 : 400}
											textAnchor="start"
											x={pad.left + barW + 8}
											y={cy}
										>
											{formatValue(selectedMetric, val)}
										</text>
									</>
								) : (
									<text
										dominantBaseline="middle"
										fill="var(--dim, #626262)"
										fontSize="11"
										fontStyle="italic"
										textAnchor="start"
										x={pad.left + 8}
										y={cy}
									>
										Failed (0% success)
									</text>
								)}
							</g>
						);
					})}
				</svg>
			</div>

			{/* Controls placed below the visual so mobile users don't obscure the chart. */}
			<div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
				<label className="flex items-center gap-2" htmlFor={schemaSelectId}>
					<span className="text-[var(--dim,#626262)]">Schema</span>
					<select
						className="border border-[var(--rule,#d8d8d8)] bg-[var(--paper,transparent)] px-2 py-1.5 text-[var(--ink,currentColor)]"
						id={schemaSelectId}
						onChange={(e) => {
							setSelectedSchema(e.target.value as SchemaType);
							setActiveName(null);
						}}
						style={{ touchAction: "manipulation" }}
						value={selectedSchema}
					>
						{SCHEMAS.map((schema) => (
							<option key={schema} value={schema}>
								{schema}
							</option>
						))}
					</select>
				</label>

				<div aria-label="Metric" className="inline-flex border border-[var(--rule,#d8d8d8)]" role="group">
					{METRICS.map((m) => {
						const pressed = selectedMetric === m.key;
						return (
							<button
								aria-pressed={pressed}
								className="border-r border-[var(--rule,#d8d8d8)] px-2.5 py-1.5 last:border-r-0"
								id={m.key === "time" ? metricSelectId : undefined}
								key={m.key}
								onClick={() => {
									setSelectedMetric(m.key);
								}}
								style={{
									background: pressed ? "var(--ink, #131313)" : "transparent",
									color: pressed ? "var(--paper, #ffffff)" : "var(--ink, currentColor)",
									touchAction: "manipulation",
								}}
								type="button"
							>
								{m.label}
							</button>
						);
					})}
				</div>
			</div>

			<figcaption className="mt-2.5 text-xs text-[var(--dim,#626262)]">
				Hatched bar highlights the best result for the selected metric. Hover, tap, or tab across bars to inspect exact values.
			</figcaption>
		</figure>
	);
};

export default JsonSchemaPerformanceCharts;
