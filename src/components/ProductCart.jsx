import { getProductImageSrc, getProductTitle, getStockInfo } from "../utils/catalogLogic";
import { formatPrice } from "../utils/format";

export default function ProductCard({ product, onSelect }) {
  const imgSrc = getProductImageSrc(product);
  const { label, isLowStock } = getStockInfo(product.stock);
  const cardClass = isLowStock ? "product-card low-stock" : "product-card";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  return (
    <article className={cardClass} onClick={() => onSelect(product.id)}>
      <img className="product-thumb" src={imgSrc} alt={product.name} onError={handleImageError} />

      <div>
        <h3 className="product-title">{getProductTitle(product)}</h3>
        <div className="product-meta">
          <span>Категория: {product.Category?.name || product.category?.name || "Без категории"}</span>
          <span>
            Количество: {label} ({product.stock} шт.)
          </span>
          {product.composition ? (
            <span>Состав: {product.composition}</span>
          ) : (
            product.description && <span>{product.description}</span>
          )}
        </div>
      </div>

      <div className="product-price-col">
        {product.discountPercent > 0 && <span className="price-old">{formatPrice(product.price)}</span>}
        <span className="price-current">{formatPrice(product.finalPrice)}</span>
        {product.discountPercent > 0 && (
          <span className="discount-badge">Скидка −{product.discountPercent}%</span>
        )}
      </div>
    </article>
  );
}
