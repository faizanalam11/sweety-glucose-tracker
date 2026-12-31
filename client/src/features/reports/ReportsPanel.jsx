import GlucoseChart from "./GlucoseChart.jsx";
import ReportCard from "./ReportCard.jsx";

export default function ReportsPanel({ reports }) {
  if (!reports) {
    return <p className="muted">Loading reports…</p>;
  }

  return (
    <section className="grid three">
      <ReportCard title="Daily" report={reports.daily} showReadings />
      <ReportCard title="Month to date" report={reports.monthToDate} />
      <ReportCard title="Previous month" report={reports.previousMonth} />
      <GlucoseChart
        monthToDate={reports.monthToDate}
        previousMonth={reports.previousMonth}
      />
    </section>
  );
}
