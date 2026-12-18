import { useEffect, useState } from 'react';
import { MAX_QUANTITY, useCart } from '../cart/CartContext.jsx';
import { formatPrice, ROAST_LABELS } from '../format.js';
import { CoffeeBag } from './CoffeeBag.jsx';
import { RoastDots } from './RoastDots.jsx';

export function ProductCard({ product }) {
  const { items, addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const inCart = items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const isFull = inCart >= MAX_QUANTITY;

  // Show "Added" for a moment after clicking, then switch back.
  useEffect(() => {
    if (!justAdded) {
      return undefined;
    }
    const timer = setTimeout(() => setJustAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [justAdded]);

  function handleAdd() {
    addItem(product);
    setJustAdded(true);
  }

  return (
    <article className="product-card">
      <div className="product-card__art" style={{ '--bag-glow': product.bagColor }}>
        <CoffeeBag
          color={product.bagColor}
          ink={product.bagInk}
          nameEn={product.nameEn}
          nameZh={product.nameZh}
          roastLevel={product.roastLevel}
        />
      </div>

      <div className="product-card__body">
        <p className="eyebrow">
          {ROAST_LABELS[product.roastGroup]} · {product.origin}
        </p>
        <h3 className="product-card__title">
          {product.nameEn}{' '}
          <span lang="zh" className="name-zh">
            {product.nameZh}
          </span>
        </h3>
        <p className="product-card__description">{product.description}</p>

        <ul className="notes" aria-label="Tasting notes">
          {product.tastingNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>

        <div className="product-card__meta">
          <RoastDots level={product.roastLevel} />
          <span>
            {product.process} · {product.weightGrams} g
          </span>
        </div>

        <div className="product-card__buy">
          <span className="price">{formatPrice(product.priceCents)}</span>
          <button type="button" className="button button--primary" onClick={handleAdd} disabled={isFull}>
            {isFull ? `Max ${MAX_QUANTITY} in cart` : justAdded ? 'Added ✓' : 'Add to cart'}
          </button>
        </div>
        <span className="visually-hidden" aria-live="polite">
          {justAdded ? `${product.nameEn} added to your cart.` : ''}
        </span>
      </div>
    </article>
  );
}
