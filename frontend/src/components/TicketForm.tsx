
type TicketFormProps = {
  title: string;
  saving: boolean;
  onTitleChange: (title: string) => void;
  onAdd: () => void;
};

export default function TicketForm({
  title,
  saving,
  onTitleChange,
  onAdd,
}: TicketFormProps) {
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (!saving) onAdd();
      }}
    >
    <input
    value={title}
    onChange={e => onTitleChange(e.target.value)}
    placeholder="Tytuł zgłoszenia"
    maxLength={255}
    />

      <button type="submit" disabled={saving}>
        {saving ? 'Zapisywanie...' : 'Dodaj'}
      </button>
    </form>
  );
}
