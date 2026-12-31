import Button from "../../components/button";
import Listing from "../../components/listing";
import { SLOTS, slotLabel } from "../../constants/slots.js";
import { formatDisplayDate } from "../../dates.js";
import { EditIcon, TrashIcon } from "../../icons";

export default function ReadingsPanel({ date, readings, onAdd, onEdit, onDelete }) {
  const allSlotsUsed = readings.length >= SLOTS.length;

  return (
    <section className="card">
      <div className="card-header">
        <h2>Readings for {formatDisplayDate(date)}</h2>
        <Button
          onClick={onAdd}
          disabled={allSlotsUsed}
          title={allSlotsUsed ? "All 4 readings added for this day." : undefined}
        >
          Add reading
        </Button>
      </div>
      {readings.length === 0 ? (
        <p className="empty">No readings yet for this day. Click Add reading to log your first one.</p>
      ) : (
        <Listing
          items={readings.map((reading) => ({
            id: reading.id,
            title: slotLabel(reading.slot),
            value: `${reading.value} mg/dl`,
            raw: reading,
          }))}
          renderActions={(item) => (
            <>
              <Button
                variant="secondary"
                size="24"
                aria-label="Edit"
                title="Edit"
                onClick={() => onEdit(item.raw)}
              >
                <EditIcon />
              </Button>
              <Button
                variant="danger"
                size="24"
                aria-label="Delete"
                title="Delete"
                onClick={() => onDelete(item.raw)}
              >
                <TrashIcon />
              </Button>
            </>
          )}
        />
      )}
    </section>
  );
}
