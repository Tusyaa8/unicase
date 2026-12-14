import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { VitalRow } from "@/src/types/database";

interface VitalsRechartsChartProps {
  rows: VitalRow[];
  emptyLabel: string;
  bpLabel: string;
  pulseLabel: string;
}

export function VitalsRechartsChart({
  rows,
  emptyLabel,
  bpLabel,
  pulseLabel,
}: VitalsRechartsChartProps) {
  const data = useMemo(() => {
    return [...rows]
      .filter(
        (r) =>
          r.bp_systolic !== null ||
          r.bp_diastolic !== null ||
          r.pulse !== null
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-12)
      .map((r) => ({
        date: r.date.slice(5),
        fullDate: r.date,
        systolic: r.bp_systolic,
        diastolic: r.bp_diastolic,
        pulse: r.pulse,
      }));
  }, [rows]);

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-base text-[#2A5C4A]">{emptyLabel}</p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#CFEBDD" />
          <XAxis
            dataKey="date"
            stroke="#2A5C4A"
            tick={{ fill: "#0F3D2E", fontSize: 12 }}
          />
          <YAxis
            stroke="#2A5C4A"
            tick={{ fill: "#0F3D2E", fontSize: 12 }}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#B8DEC9",
              borderRadius: "12px",
              color: "#0F3D2E",
              fontSize: "14px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "13px", color: "#0F3D2E" }} />
          <Line
            type="monotone"
            dataKey="systolic"
            name={`${bpLabel} (Sys)`}
            stroke="#1F8A5B"
            strokeWidth={3}
            dot={{ r: 4, fill: "#1F8A5B" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="diastolic"
            name={`${bpLabel} (Dia)`}
            stroke="#68B591"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#68B591" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="pulse"
            name={pulseLabel}
            stroke="#0F3D2E"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3.5, fill: "#0F3D2E" }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
