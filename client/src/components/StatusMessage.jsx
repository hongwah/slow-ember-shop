// One component for loading, empty and error states, so they all look the same.
// role="alert" makes screen readers announce errors straight away.
export function StatusMessage({ type = 'info', title, children, action }) {
  return (
    <div className={`status status--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {title && <p className="status__title">{title}</p>}
      {children && <div className="status__body">{children}</div>}
      {action && <div className="status__action">{action}</div>}
    </div>
  );
}
