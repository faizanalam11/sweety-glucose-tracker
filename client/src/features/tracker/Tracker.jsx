import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api.js";
import Button from "../../components/button";
import DatePicker from "../../components/date-picker";
import Modal from "../../components/modal";
import Tabs from "../../components/tabs";
import { todayIso } from "../../dates.js";
import DeleteReadingModal from "../readings/DeleteReadingModal.jsx";
import ReadingsPanel from "../readings/ReadingsPanel.jsx";

const ReadingForm = lazy(() => import("../readings/ReadingForm.jsx"));
const ReportsPanel = lazy(() => import("../reports/ReportsPanel.jsx"));

const VIEW_TABS = [
  { value: "readings", label: "Readings" },
  { value: "reports", label: "Reports" },
];

export default function Tracker({ user, onLogout }) {
  const [view, setView] = useState("readings");
  const [date, setDate] = useState(todayIso());
  const [readings, setReadings] = useState([]);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const requestIdRef = useRef(0);
  const modalSessionRef = useRef(0);

  async function refresh(selectedDate = date) {
    const requestId = ++requestIdRef.current;
    const [readingsData, reportsData] = await Promise.all([
      api(`/api/readings?date=${selectedDate}`),
      api(`/api/reports?date=${selectedDate}`),
    ]);
    if (requestId !== requestIdRef.current) return;
    setReadings(Array.isArray(readingsData?.readings) ? readingsData.readings : []);
    setReports(reportsData ?? null);
  }

  useEffect(() => {
    let active = true;
    setError("");
    setReadings([]);
    setReports(null);
    refresh(date).catch((err) => {
      if (active) setError(err.message);
    });
    return () => {
      active = false;
    };
  }, [date]);

  const usedSlots = useMemo(() => new Set(readings.map((row) => row.slot)), [readings]);

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Sweety</p>
          <h1>Hello, {user.name}</h1>
        </div>
        <Button variant="secondary" onClick={onLogout}>
          Log out
        </Button>
      </header>

      <div className="toolbar">
        <DatePicker value={date} max={todayIso()} onChange={setDate} />
        <Tabs items={VIEW_TABS} value={view} onChange={setView} ariaLabel="Views" />
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div key={view} className="tab-panel" role="tabpanel">
        {view === "readings" ? (
          <ReadingsPanel
            date={date}
            readings={readings}
            onAdd={() => {
              if (usedSlots.size >= 4) return;
              modalSessionRef.current += 1;
              setEditing(null);
              setModalOpen(true);
            }}
            onEdit={(reading) => {
              modalSessionRef.current += 1;
              setEditing(reading);
              setModalOpen(true);
            }}
            onDelete={(reading) => setDeleting(reading)}
          />
        ) : (
          <Suspense fallback={<p className="muted">Loading reports…</p>}>
            <ReportsPanel reports={reports} />
          </Suspense>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (formBusy) return;
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit reading" : "Add a reading"}
      >
        <Suspense fallback={<p className="muted">Loading form…</p>}>
          <ReadingForm
            sessionId={modalSessionRef.current}
            date={date}
            usedSlots={usedSlots}
            editing={editing}
            onBusyChange={setFormBusy}
            onSaved={async (savedSessionId) => {
              if (savedSessionId === modalSessionRef.current) {
                setModalOpen(false);
                setEditing(null);
              }
              try {
                await refresh(date);
              } catch (err) {
                setError(err.message);
              }
            }}
            onError={setError}
          />
        </Suspense>
      </Modal>

      <DeleteReadingModal
        reading={deleting}
        busy={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          setError("");
          setDeleteBusy(true);
          try {
            await api(`/api/readings/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            await refresh(date);
          } catch (err) {
            setError(err.message);
            setDeleting(null);
          } finally {
            setDeleteBusy(false);
          }
        }}
      />
    </main>
  );
}
