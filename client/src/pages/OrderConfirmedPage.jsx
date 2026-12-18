import { Link, useLocation } from 'react-router';
import { StatusMessage } from '../components/StatusMessage.jsx';
import { formatDateTime, formatPrice } from '../format.js';

export function OrderConfirmedPage() {
  // The order details come from the checkout page (router state),
  // not from a public API call, so other people's orders can never be looked up.
  const order = useLocation().state?.order;

  if (!order) {
    return (
      <div className="container section narrow">
        <h1>Order placed</h1>
        <StatusMessage
          title="Your order details are no longer on this page."
          action={
            <Link to="/" className="button button--primary">
              Back to the shop
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container section narrow">
      <p className="eyebrow">Thank you</p>
      <h1>Order {order.number} placed</h1>
      <p className="muted">Placed on {formatDateTime(order.createdAt)}. Status: pending.</p>

      <div className="summary-box">
        <ul className="summary-list">
          {order.items.map((item) => (
            <li key={item.productId}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>{formatPrice(item.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <p className="summary-box__row">
          <span>Total</span>
          <strong>{formatPrice(order.totalCents)}</strong>
        </p>
      </div>

      <StatusMessage type="note" title="This is a demo shop.">
        No payment was taken and nothing will be shipped.
      </StatusMessage>

      <Link to="/" className="button">
        Continue shopping
      </Link>
    </div>
  );
}
