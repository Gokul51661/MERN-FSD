export default function Message({ type = 'info', text, details = [] }) {
  if (!text) {
    return null;
  }

  const role = type === 'error' ? 'alert' : 'status';

  return (
    <div className={`message message-${type}`} role={role}>
      <p>{text}</p>
      {details.length > 0 && (
        <ul className="message-list">
          {details.map((item, idx) => (
            <li key={`${item}-${idx}`}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
