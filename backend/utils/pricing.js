export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_CHARGE = 49;

export const roundCurrency = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const calculateTotals = (items = []) => {
  let subtotal = 0;
  let totalQuantity = 0;

  for (const item of items) {
    const price = Number(item.price) || 0;
    const quantity = Number(item.quantity) || 0;
    subtotal += price * quantity;
    totalQuantity += quantity;
  }

  subtotal = roundCurrency(subtotal);
  const shippingCharge =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_CHARGE;
  const totalAmount = roundCurrency(subtotal + shippingCharge);

  return {
    subtotal,
    totalQuantity,
    shippingCharge,
    totalAmount,
  };
};
