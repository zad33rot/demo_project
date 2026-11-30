// Скидку и итоговую цену считает сервер (discountPercent, finalPrice) — здесь только отображение.
export function getProductImageSrc(product) {
  const raw = product?.image || "";
  if (!raw) {
    return "/picture.png";
  }
  return raw.startsWith("/") ? raw : `/images/${raw}`;
}

// Статусы остатка считаем прямо от product.stock
export function getStockInfo(stock) {
  const value = Number(stock) || 0;
  let label = "нет в наличии";
  if (value > 5) {
    label = "много";
  } else if (value > 0) {
    label = "мало";
  }
  return { label, isLowStock: value <= 3 };
}

export function getProductTitle(product) {
  if (!product) {
    return "";
  }
  return product.manufacturerName
    ? `${product.manufacturerName} | ${product.name}`
    : product.name;
}
