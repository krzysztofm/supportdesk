type TicketFormProps = {
  title: string;
  saving: boolean;
  disabled: boolean;
  onTitleChange: (title: string) => void;
  onAdd: () => void;
};

export default function TicketForm({ title, saving, disabled, onTitleChange, onAdd }: TicketFormProps) {
  return (
    <form className="ticket-form" onSubmit={event => {
      event.preventDefault();
      if (!disabled && title.trim()) onAdd();
    }}>
      <div className="form-field">
        <label htmlFor="ticket-title">Tytuł zgłoszenia</label>
        <input id="ticket-title" value={title} onChange={event => onTitleChange(event.target.value)} placeholder="Np. Problem z dostępem do poczty" maxLength={255} required disabled={saving} />
      </div>
      <button className="button primary" type="submit" disabled={disabled || !title.trim()}>{saving ? 'Zapisywanie…' : '+ Dodaj zgłoszenie'}</button>
    </form>
  );
}
