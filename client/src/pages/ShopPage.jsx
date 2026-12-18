import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'dark', label: 'Dark' },
];

export function ShopPage() {
  // The chosen roast lives in the URL (?roast=dark), so a filtered page can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const roastParam = searchParams.get('roast');
  const roast = FILTERS.some((filter) => filter.id === roastParam) ? roastParam : 'all';

  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the filter changes before the answer arrives, cancel the old request,
    // so an old, slower answer can never overwrite a newer one.
    const controller = new AbortController();
    setStatus('loading');

    api
      .getProducts(roast, controller.signal)
      .then((data) => {
        setProducts(data.products);
        setStatus('ready');
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return;
        }
        setErrorMessage(error.message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [roast, reloadCount]);

  function chooseRoast(id) {
    setSearchParams(id === 'all' ? {} : { roast: id });
  }

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <p className="eyebrow eyebrow--light">Small-batch coffee roasters</p>
          <h1 className="hero__title">
            Roasted slowly,
            <br />
            for a better cup.
          </h1>
          <p className="hero__text" lang="zh">
            慢一点，才烘得出好味道。
          </p>
          <p className="hero__text">
            Four coffees, roasted in small batches. Pick a roast, fill your cart, and place an order.
          </p>
        </div>
      </section>

      <section className="container section" aria-labelledby="coffees-title">
        <div className="section-head">
          <h2 id="coffees-title">Our coffees</h2>
          <div className="filters" role="group" aria-label="Filter by roast">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={roast === filter.id ? 'chip chip--active' : 'chip'}
                aria-pressed={roast === filter.id}
                onClick={() => chooseRoast(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {status === 'loading' && <StatusMessage title="Loading coffees…" />}

        {status === 'error' && (
          <StatusMessage
            type="error"
            title="We couldn't load the coffees."
            action={
              <button type="button" className="button" onClick={() => setReloadCount((count) => count + 1)}>
                Try again
              </button>
            }
          >
            {errorMessage}
          </StatusMessage>
        )}

        {status === 'ready' && products.length === 0 && (
          <StatusMessage title="No coffees in this roast right now." />
        )}

        {status === 'ready' && products.length > 0 && (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
