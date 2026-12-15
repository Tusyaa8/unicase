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
      <p className="py-8 text-center text-[1rem] text-[#1B4838]">{emptyLabel}</p>
    );
  }

  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 16, left: -10, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#B8DEC9" />
          <XAxis
            dataKey="date"
            stroke="#1B4838"
            tick={{ fill: "#0B2E22", fontSize: 14 }}
          />
          <YAxis
            stroke="#1B4838"
            tick={{ fill: "#0B2E22", fontSize: 14 }}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#5C9D7B",
              borderRadius: "12px",
              color: "#0B2E22",
              fontSize: "16px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "15px", color: "#0B2E22" }} />
          <Line
            type="monotone"
            dataKey="systolic"
            name={`${bpLabel} (Sys)`}
            stroke="#17724B"
            strokeWidth={3}
            dot={{ r: 5, fill: "#17724B" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="diastolic"
            name={`${bpLabel} (Dia)`}
            stroke="#3C8D67"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#3C8D67" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="pulse"
            name={pulseLabel}
            stroke="#0B2E22"
            strokeWidth={2.5}
            strokeDasharray="5 4"
            dot={{ r: 4, fill: "#0B2E22" }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
