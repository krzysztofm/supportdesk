type TicketFormProps = {
  title: string;
  saving: boolean;
  disabled: boolean;
  onTitleChange: (title: string) => void;
  onAdd: () => void;
};

export default function TicketForm({ title, saving, disabled, onTitleChange, onAdd }: TicketFormProps) {
  return (
    <form onSubmit={e => {
      e.preventDefault();
      if (!disabled && title.trim()) onAdd();
    }}>
      <input
        value={title}
        onChange={e => onTitleChange(e.target.value)}
        placeholder="Tytuł zgłoszenia"
        maxLength={255}
        required
        disabled={saving}
      />
      <button type="submit" disabled={disabled || !title.trim()}>
        {saving ? 'Zapisywanie...' : 'Dodaj'}
      </button>
    </form>
  );
}
