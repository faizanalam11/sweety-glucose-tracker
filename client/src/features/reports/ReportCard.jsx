import Listing from "../../components/listing";
import { formatRange } from "../../dates.js";

export default function ReportCard({ title, report, showReadings = false }) {
  return (
    <article className="card">
      <h2>{title}</h2>
      <p className="muted">{formatRange(report.start, report.end)}</p>
      {report.empty ? (
        <p className="empty">No readings in this period yet. Add a reading to see your average, high, and low.</p>
      ) : (
        <>
          <dl className="stats">
            <div>
              <dt>Average</dt>
              <dd>{report.average.toFixed(1)} mg/dl</dd>
            </div>
            <div>
              <dt>Highest</dt>
              <dd>{report.highest} mg/dl</dd>
            </div>
            <div>
              <dt>Lowest</dt>
              <dd>{report.lowest} mg/dl</dd>
            </div>
            <div>
              <dt>Readings</dt>
              <dd>{report.count}</dd>
            </div>
          </dl>
          {showReadings && (
            <Listing
              compact
              items={report.readings.map((reading) => ({
                id: reading.id,
                title: reading.slotLabel,
                value: `${reading.value} mg/dl`,
              }))}
            />
          )}
        </>
      )}
    </article>
  );
}
