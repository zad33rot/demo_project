import { useEffect, useRef, useState } from "react";
import { createOrder, getErrorMessage, getProduct } from "../services/api";
import { getProductImageSrc, getProductTitle, getStockInfo } from "../utils/catalogLogic";
import { formatPrice } from "../utils/format";

export default function ProductDetailPage({ productId, user, onGoLogin, onBack, onNotice }) {
  const [state, setState] = useState({ status: "loading", product: null, error: "" });
  const [retryToken, setRetryToken] = useState(0);

  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);

  // GET /api/products/:id
  useEffect(() => {
    const controller = new AbortController();
    getProduct(productId, controller.signal)
      .then((product) => setState({ status: "ready", product, error: "" }))
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setState({ status: "error", product: null, error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [productId, retryToken]);

  const handleRetry = () => {
    setState({ status: "loading", product: null, error: "" });
    setRetryToken((value) => value + 1);
  };

  if (state.status === "loading") {
    return <div className="panel">Загрузка...</div>;
  }

  if (state.status === "error") {
    return (
      <div className="notice notice-error" role="alert">
        <div className="notice-body">
          <span className="notice-icon">⛔</span>
          <div>
            <strong>Не удалось загрузить товар</strong>
            <div>{state.error}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn" onClick={handleRetry}>
            Повторить
          </button>
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
      </div>
    );
  }

  const product = state.product;
  const { label, isLowStock } = getStockInfo(product.stock);
  const categoryName = product.Category?.name || product.category?.name || "Без категории";

  const validateQuantity = (raw) => {
    if (raw === "") {
      return "Введите количество.";
    }
    if (!/^\d+$/.test(raw)) {
      return "Введите целое положительное число.";
    }
    const value = Number(raw);
    if (value < 1) {
      return "Количество должно быть больше нуля.";
    }
    if (value > product.stock) {
      return `Доступно не более ${product.stock} шт.`;
    }
    return "";
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    setQuantity(raw);
    setFieldError(validateQuantity(raw));
    setSubmitError("");
  };

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  // POST /api/orders { productId, quantity } + x-user-id
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitLock.current) {
      return;
    }

    const validationError = validateQuantity(quantity);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setSubmitError("");

    try {
      const order = await createOrder(user.id, {
        productId: product.id,
        quantity: Number(quantity),
      });

      // Обновляем остаток и скидку на экране свежими данными сервера
      try {
        const fresh = await getProduct(product.id);
        setState({ status: "ready", product: fresh, error: "" });
      } catch {
        const newStock = order.product?.stock ?? Math.max(0, product.stock - Number(quantity));
        setState({ status: "ready", product: { ...product, stock: newStock }, error: "" });
      }

      setQuantity("1");
      setFieldError("");
      onNotice({
        type: "info",
        title: "Заказ оформлен",
        message: `Заказ №${order.id} на сумму ${formatPrice(order.totalPrice)} успешно создан.`,
      });
    } catch (error) {
      // 400 (не хватает на складе / некорректное число) и прочие ошибки — рядом с формой
      setSubmitError(getErrorMessage(error));
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const outOfStock = product.stock <= 0;

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>{getProductTitle(product)}</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="detail-grid">
        <img
          className="detail-image"
          src={getProductImageSrc(product)}
          alt={product.name}
          onError={handleImageError}
        />

        <div>
          <div className="product-meta">
            <span>Категория: {categoryName}</span>
            {product.composition && <span>Состав: {product.composition}</span>}
            {product.description && <span>Описание: {product.description}</span>}
            <span style={isLowStock ? { color: "#b91c1c", fontWeight: 600 } : undefined}>
              Остаток на складе: {product.stock} шт. ({label})
            </span>
          </div>

          <div className="product-price-col" style={{ alignItems: "flex-start", margin: "14px 0" }}>
            {product.discountPercent > 0 && <span className="price-old">{formatPrice(product.price)}</span>}
            <span className="price-current">{formatPrice(product.finalPrice)}</span>
            {product.discountPercent > 0 && (
              <span className="discount-badge">
                Скидка −{product.discountPercent}% (нет заказов за последний месяц)
              </span>
            )}
          </div>

          {!user ? (
            <>
              <div className="notice notice-info">
                <div className="notice-body">
                  <span className="notice-icon">ℹ️</span>
                  <span>Чтобы оформить заказ, войдите в систему.</span>
                </div>
              </div>
              <button type="button" className="btn btn-primary" onClick={onGoLogin}>
                Войти
              </button>
            </>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="quantity-input">
                <strong>Количество:</strong>
              </label>
              <input
                id="quantity-input"
                className="input"
                inputMode="numeric"
                value={quantity}
                onChange={handleQuantityChange}
                disabled={outOfStock || submitting}
              />

              <div className="field-hint">
                {outOfStock ? "Товара нет в наличии." : `Доступно к заказу: от 1 до ${product.stock} шт.`}
              </div>

              {fieldError && <div className="field-error">{fieldError}</div>}
              {submitError && (
                <div className="field-error" role="alert">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ marginTop: 12 }}
                disabled={submitting || outOfStock}
              >
                {submitting ? "Загрузка..." : "Оформить заказ"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
