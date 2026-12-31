import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Button from "../../components/button";
import { formatDisplayDate, formatShortDate } from "../../dates.js";
import "./glucose-chart.css";

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <span className="chart-tooltip-date">{formatDisplayDate(point.date)}</span>
      <span className="chart-tooltip-slot">{point.slotLabel}</span>
      <span className="chart-tooltip-value">{point.value} mg/dl</span>
    </div>
  );
}

export default function GlucoseChart({ monthToDate, previousMonth }) {
  const [range, setRange] = useState("monthToDate");
  const active = range === "monthToDate" ? monthToDate : previousMonth;
  const data = (active?.readings || []).map((reading) => ({
    ...reading,
    axisLabel: formatShortDate(reading.date),
  }));

  return (
    <article className="card chart-card">
      <div className="chart-header">
        <h2>Glucose trend</h2>
        <div className="chart-toggle">
          <Button
            variant={range === "monthToDate" ? "primary" : "secondary"}
            size="24"
            onClick={() => setRange("monthToDate")}
          >
            Month to date
          </Button>
          <Button
            variant={range === "previousMonth" ? "primary" : "secondary"}
            size="24"
            onClick={() => setRange("previousMonth")}
          >
            Previous month
          </Button>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="empty">No readings in this period to chart yet.</p>
      ) : (
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
              <CartesianGrid stroke="#e2d8c8" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="axisLabel"
                tick={{ fontSize: 11, fill: "#5d6b63" }}
                tickLine={false}
                axisLine={{ stroke: "#e2d8c8" }}
              />
              <YAxis
                domain={["dataMin - 10", "dataMax + 10"]}
                tick={{ fontSize: 11, fill: "#5d6b63" }}
                tickLine={false}
                axisLine={false}
                width={42}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#1f7a5c"
                strokeWidth={2}
                dot={{ r: 3, fill: "#1f7a5c", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#19634a" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
