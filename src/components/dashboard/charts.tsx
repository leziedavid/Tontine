"use client";

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from "recharts";
import { MonthlyPoint, DistributionPoint } from "@/types/interface";

// Palette du thème shadcn déjà en place (globals.css --chart-1..5) — jamais de couleurs
// inventées, ordre fixe, cohérent en clair/sombre.
const CHART_COLORS = [
    "var(--color-chart-1)",
    "var(--color-chart-2)",
    "var(--color-chart-3)",
    "var(--color-chart-4)",
    "var(--color-chart-5)",
];

const monthLabel = (isoMonth: string) => {
    const [y, m] = isoMonth.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "short" });
};

const formatAmount = (v: number) => `${v.toLocaleString("fr-FR")} F`;
const tooltipAmountFormatter = (value: unknown) => formatAmount(typeof value === "number" ? value : Number(value ?? 0));

function EmptyState({ message }: { message: string }) {
    return <p className="text-sm text-muted-foreground py-10 text-center">{message}</p>;
}

export function CollectionsAreaChart({ data }: { data: MonthlyPoint[] }) {
    if (data.every((d) => d.amount === 0)) return <EmptyState message="Aucune cotisation collectée sur cette période." />;
    return (
        <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" tickFormatter={monthLabel} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${(v / 1000).toLocaleString("fr-FR")}k`} />
                <Tooltip
                    formatter={tooltipAmountFormatter}
                    labelFormatter={(l) => monthLabel(String(l))}
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}
                />
                <Area type="monotone" dataKey="amount" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.18} strokeWidth={2} name="Collecté" />
            </AreaChart>
        </ResponsiveContainer>
    );
}

export function DistributionPieChart({ data }: { data: DistributionPoint[] }) {
    if (data.length === 0) return <EmptyState message="Aucune donnée disponible." />;
    return (
        <ResponsiveContainer width="100%" height={260}>
            <PieChart>
                <Pie data={data} dataKey="value" nameKey="label" innerRadius={56} outerRadius={90} paddingAngle={2} strokeWidth={2} stroke="var(--card)">
                    {data.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }} />
            </PieChart>
        </ResponsiveContainer>
    );
}

export function DistributionBarChart({ data }: { data: DistributionPoint[] }) {
    if (data.length === 0) return <EmptyState message="Aucune donnée disponible." />;
    return (
        <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="value" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} name="Membres" />
            </BarChart>
        </ResponsiveContainer>
    );
}

export function ContributionsGroupedBarChart({ data }: { data: { label: string; attendu: number; recu: number }[] }) {
    if (data.length === 0) return <EmptyState message="Aucune tontine à afficher." />;
    return (
        <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${(v / 1000).toLocaleString("fr-FR")}k`} />
                <Tooltip
                    formatter={tooltipAmountFormatter}
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }} />
                <Bar dataKey="attendu" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} name="Attendu" />
                <Bar dataKey="recu" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} name="Reçu" />
            </BarChart>
        </ResponsiveContainer>
    );
}
