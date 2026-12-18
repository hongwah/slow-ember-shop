// Prices are kept in sen (whole numbers) to avoid rounding problems,
// and only turned into ringgit for display.
export function formatPrice(cents) {
  return `RM ${(cents / 100).toFixed(2)}`;
}

export function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const ROAST_LABELS = {
  light: 'Light roast',
  medium: 'Medium roast',
  dark: 'Dark roast',
};

export const STATUS_LABELS = {
  pending: 'Pending',
  preparing: 'Preparing',
  shipped: 'Shipped',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
