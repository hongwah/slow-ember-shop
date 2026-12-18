import { MAX_QUANTITY } from '../cart/CartContext.jsx';

export function QuantityInput({ value, onChange, label }) {
  return (
    <div className="quantity" role="group" aria-label={label}>
      <button
        type="button"
        className="quantity__button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="quantity__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="quantity__button"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QUANTITY}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
