import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';

const STORAGE_KEY = 'slow-ember-cart';
export const MAX_QUANTITY = 20;

const CartContext = createContext(null);

function clampQuantity(quantity) {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity)));
}

// All the ways the cart can change, in one place. Each case returns a NEW array
// instead of changing the old one, so React notices the change.
function cartReducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { product } = action;
      const existing = items.find((item) => item.productId === product.id);
      if (existing) {
        return items.map((item) =>
          item.productId === product.id ? { ...item, quantity: clampQuantity(item.quantity + 1) } : item
        );
      }
      return [
        ...items,
        {
          productId: product.id,
          nameEn: product.nameEn,
          nameZh: product.nameZh,
          priceCents: product.priceCents,
          roastLevel: product.roastLevel,
          bagColor: product.bagColor,
          bagInk: product.bagInk,
          quantity: 1,
        },
      ];
    }
    case 'setQuantity':
      return items.map((item) =>
        item.productId === action.productId ? { ...item, quantity: clampQuantity(action.quantity) } : item
      );
    case 'remove':
      return items.filter((item) => item.productId !== action.productId);
    case 'clear':
      return [];
    default:
      return items;
  }
}

// The cart is saved in localStorage so it survives a page refresh.
// It holds no personal data, only which coffees and how many.
// Anything read back is checked, because localStorage can be edited by hand.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) {
      return [];
    }
    return saved
      .filter(
        (item) =>
          Number.isInteger(item?.productId) &&
          Number.isInteger(item.quantity) &&
          Number.isInteger(item.priceCents) &&
          typeof item.nameEn === 'string'
      )
      .map((item) => ({ ...item, quantity: clampQuantity(item.quantity) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be full or blocked (e.g. private browsing). The cart still works for this visit.
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      // Derived values: worked out from `items`, never stored separately.
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      // Only for display. The server works out the real total from its own prices.
      subtotalCents: items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
      addItem: (product) => dispatch({ type: 'add', product }),
      setQuantity: (productId, quantity) => dispatch({ type: 'setQuantity', productId, quantity }),
      removeItem: (productId) => dispatch({ type: 'remove', productId }),
      clearCart: () => dispatch({ type: 'clear' }),
    }),
    [items]
  );

  // In React 19 a context object can be used directly as the provider.
  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) {
    throw new Error('useCart must be used inside <CartProvider>.');
  }
  return cart;
}
