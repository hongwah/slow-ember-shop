import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';
import { formatDateTime, formatPrice, STATUS_LABELS } from '../format.js';

const STATUSES = Object.keys(STATUS_LABELS);

export function AdminOrdersPage() {
  const { session, logout } = useAuth();
  const token = session.token;

  const [statusFilter, setStatusFilter] = useState('all');
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadState, setLoadState] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoadState('loading');

    Promise.all([
      api.getAdminOrders(token, statusFilter, controller.signal),
      api.getAdminSummary(token, controller.signal),
    ])
      .then(([ordersData, summaryData]) => {
        setOrders(ordersData.orders);
        setSummary(summaryData.summary);
        setLoadState('ready');
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return;
        }
        if (error.status === 401) {
          logout();
          return;
        }
        setLoadError(error.message);
        setLoadState('error');
      });

    return () => controller.abort();
  }, [token, statusFilter, reloadCount, logout]);

  async function changeStatus(orderId, newStatus) {
    setUpdatingId(orderId);
    setActionError('');
    try {
      const { order } = await api.updateOrderStatus(token, orderId, newStatus);
      setOrders((current) =>
        current
          .map((item) => (item.id === orderId ? { ...item, status: order.status, updatedAt: order.updatedAt } : item))
          // When a filter is on, an order that no longer matches it leaves the list.
          .filter((item) => statusFilter === 'all' || item.status === statusFilter)
      );
      const { summary: newSummary } = await api.getAdminSummary(token);
      setSummary(newSummary);
    } catch (error) {
      if (error.status === 401) {
        logout();
        return;
      }
      setActionError(error.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <h1>Orders</h1>
          <p className="muted small">Signed in as {session.email}</p>
        </div>
        <button type="button" className="button" onClick={logout}>
          Log out
        </button>
      </div>

      {summary && (
        <dl className="stats">
          <div className="stats__item">
            <dt>Total orders</dt>
            <dd>{summary.totalOrders}</dd>
          </div>
          <div className="stats__item">
            <dt>Pending</dt>
            <dd>{summary.pendingOrders}</dd>
          </div>
          <div className="stats__item">
            <dt>Revenue (excl. cancelled)</dt>
            <dd>{formatPrice(summary.revenueCents)}</dd>
          </div>
        </dl>
      )}

      <div className="toolbar">
        <label htmlFor="status-filter">Show</label>
        <select id="status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All orders</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {actionError && <StatusMessage type="error" title={actionError} />}

      {loadState === 'loading' && <StatusMessage title="Loading orders…" />}

      {loadState === 'error' && (
        <StatusMessage
          type="error"
          title="We couldn't load the orders."
          action={
            <button type="button" className="button" onClick={() => setReloadCount((count) => count + 1)}>
              Try again
            </button>
          }
        >
          {loadError}
        </StatusMessage>
      )}

      {loadState === 'ready' && orders.length === 0 && <StatusMessage title="No orders to show." />}

      {loadState === 'ready' && orders.length > 0 && (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id} className="order-card">
              <div className="order-card__head">
                <div>
                  <p className="order-card__number">{order.number}</p>
                  <p className="muted small">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="order-card__status">
                  <label htmlFor={`status-${order.id}`} className="visually-hidden">
                    Status of order {order.number}
                  </label>
                  <select
                    id={`status-${order.id}`}
                    className={`status-select status-select--${order.status}`}
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(event) => changeStatus(order.id, event.target.value)}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="order-card__body">
                <div>
                  <p className="order-card__label">Customer</p>
                  <p>{order.customer.name}</p>
                  <p className="muted small">
                    {order.customer.email} · {order.customer.phone}
                  </p>
                  <p className="muted small">{order.customer.address}</p>
                </div>
                <div>
                  <p className="order-card__label">Items</p>
                  <ul className="summary-list">
                    {order.items.map((item) => (
                      <li key={item.productId}>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>{formatPrice(item.unitPriceCents * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="summary-box__row">
                    <span>Total</span>
                    <strong>{formatPrice(order.totalCents)}</strong>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
