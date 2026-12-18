import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { api } from '../api.js';
import { useCart } from '../cart/CartContext.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';
import { formatPrice } from '../format.js';

const EMPTY_FORM = { name: '', email: '', phone: '', address: '' };

// Quick checks in the browser, so mistakes show up before sending.
// The server repeats every check, because browser checks can be skipped.
function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) {
    errors.name = 'Please enter your name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!/^\+?[0-9][0-9\s-]{6,19}$/.test(form.phone.trim())) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (form.address.trim().length < 10) {
    errors.address = 'Please enter a full delivery address.';
  }
  return errors;
}

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutPage() {
  const { items, subtotalCents, clearCart } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (items.length === 0 && !isSubmitting) {
    return <Navigate to="/cart" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const foundErrors = validate(form);
    setErrors(foundErrors);
    setSubmitError('');
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const { order } = await api.createOrder({
        customer: form,
        // Only ids and quantities are sent. The server looks up the prices itself.
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      });
      navigate('/order-confirmed', { replace: true, state: { order } });
      clearCart();
    } catch (error) {
      setSubmitError(error.message);
      if (error.details) {
        setErrors(error.details);
      }
      setIsSubmitting(false);
    }
  }

  function inputProps(name) {
    return {
      id: name,
      name,
      value: form[name],
      onChange: handleChange,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    };
  }

  return (
    <div className="container section checkout">
      <div>
        <h1>Checkout</h1>
        <StatusMessage type="note" title="This is a demo shop.">
          No payment is taken and nothing is shipped. Please use made-up details, not your real address.
        </StatusMessage>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <Field id="name" label="Full name" error={errors.name}>
            <input {...inputProps('name')} autoComplete="name" maxLength={80} />
          </Field>
          <Field id="email" label="Email" error={errors.email}>
            <input {...inputProps('email')} type="email" autoComplete="email" maxLength={120} />
          </Field>
          <Field id="phone" label="Phone" error={errors.phone}>
            <input {...inputProps('phone')} type="tel" autoComplete="tel" maxLength={20} />
          </Field>
          <Field id="address" label="Delivery address" error={errors.address}>
            <textarea {...inputProps('address')} autoComplete="street-address" rows={3} maxLength={300} />
          </Field>

          {submitError && <StatusMessage type="error" title={submitError} />}
          {errors.items && <StatusMessage type="error" title={errors.items} />}

          <button type="submit" className="button button--primary button--block" disabled={isSubmitting}>
            {isSubmitting ? 'Placing order…' : `Place order · ${formatPrice(subtotalCents)}`}
          </button>
        </form>
      </div>

      <aside className="summary-box" aria-labelledby="summary-title">
        <h2 id="summary-title" className="summary-box__title">
          Order summary
        </h2>
        <ul className="summary-list">
          {items.map((item) => (
            <li key={item.productId}>
              <span>
                {item.nameEn} × {item.quantity}
              </span>
              <span>{formatPrice(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="summary-box__row">
          <span>Subtotal</span>
          <strong>{formatPrice(subtotalCents)}</strong>
        </p>
      </aside>
    </div>
  );
}
