import { Link } from 'react-router';
import { useCart } from '../cart/CartContext.jsx';
import { CoffeeBag } from '../components/CoffeeBag.jsx';
import { QuantityInput } from '../components/QuantityInput.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';
import { formatPrice } from '../format.js';

export function CartPage() {
  const { items, subtotalCents, setQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="container section narrow">
        <h1>Your cart</h1>
        <StatusMessage
          title="Your cart is empty."
          action={
            <Link to="/" className="button button--primary">
              Browse coffees
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container section narrow">
      <h1>Your cart</h1>

      <ul className="cart-list">
        {items.map((item) => (
          <li key={item.productId} className="cart-line">
            <CoffeeBag
              size="small"
              color={item.bagColor}
              ink={item.bagInk}
              nameEn={item.nameEn}
              nameZh={item.nameZh}
              roastLevel={item.roastLevel}
            />
            <div className="cart-line__info">
              <p className="cart-line__name">
                {item.nameEn}{' '}
                <span lang="zh" className="name-zh">
                  {item.nameZh}
                </span>
              </p>
              <p className="muted">{formatPrice(item.priceCents)} each</p>
              <button
                type="button"
                className="link-button"
                onClick={() => removeItem(item.productId)}
                aria-label={`Remove ${item.nameEn} from cart`}
              >
                Remove
              </button>
            </div>
            <QuantityInput
              value={item.quantity}
              onChange={(quantity) => setQuantity(item.productId, quantity)}
              label={`Quantity of ${item.nameEn}`}
            />
            <p className="cart-line__total">{formatPrice(item.priceCents * item.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="summary-box">
        <p className="summary-box__row">
          <span>Subtotal</span>
          <strong>{formatPrice(subtotalCents)}</strong>
        </p>
        <p className="muted small">The final total is confirmed by our server when you place the order.</p>
        <Link to="/checkout" className="button button--primary button--block">
          Go to checkout
        </Link>
      </div>
    </div>
  );
}
