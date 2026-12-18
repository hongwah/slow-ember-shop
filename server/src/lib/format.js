// Turns a database id like 42 into a friendlier order number like "SE-00042".
export function formatOrderNumber(id) {
  return `SE-${String(id).padStart(5, '0')}`;
}
