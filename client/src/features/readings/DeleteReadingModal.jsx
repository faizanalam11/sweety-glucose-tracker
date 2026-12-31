import Button from "../../components/button";
import Modal from "../../components/modal";
import { slotLabel } from "../../constants/slots.js";

export default function DeleteReadingModal({ reading, busy, onClose, onConfirm }) {
  return (
    <Modal
      open={Boolean(reading)}
      onClose={() => {
        if (!busy) onClose();
      }}
      title="Delete reading"
    >
      {reading && (
        <div className="stack">
          <p className="muted">
            Delete the {slotLabel(reading.slot)} reading ({reading.value} mg/dl)?
          </p>
          <div className="row-actions">
            <Button variant="danger" disabled={busy} onClick={onConfirm}>
              {busy ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
