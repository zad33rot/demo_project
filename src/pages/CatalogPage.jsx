import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCart";
import { getCategories, getErrorMessage, getProducts } from "../services/api";

const SEARCH_DEBOUNCE_MS = 300;

export default function CatalogPage({
  title,
  user,
  search,
  categoryId,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onSelectProduct,
}) {
  const isAuth = Boolean(user);

  const [categories, setCategories] = useState([]);
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [retryToken, setRetryToken] = useState(0);
  // loading вычисляем: ответ относится к другому набору параметров -> ещё грузим
  const [result, setResult] = useState({ key: null, products: [], error: "" });

  // Категории грузим при открытии экрана
  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then(setCategories)
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.warn("Категории не загружены:", getErrorMessage(error));
        }
      });
    return () => controller.abort();
  }, []);

  // Небольшая задержка, чтобы не слать запрос на каждую букву
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // Гость получает весь каталог без параметров
  const effSearch = isAuth ? debouncedSearch : "";
  const effCategory = isAuth ? categoryId : "all";
  const effSort = isAuth ? sortBy : "";
  const requestKey = [effSearch, effCategory, effSort, retryToken].join("|");

  // Любое изменение поиска/категории/сортировки -> GET /api/products?search=...&categoryId=...&sort=...
  useEffect(() => {
    const controller = new AbortController();
    getProducts({ search: effSearch, categoryId: effCategory, sort: effSort }, controller.signal)
      .then((data) => setResult({ key: requestKey, products: data, error: "" }))
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setResult({ key: requestKey, products: [], error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, effSearch, effCategory, effSort]);

  const loading = result.key !== requestKey;
  const { products, error } = result;

  return (
    <div>
      <div className="page-bar">
        <h1>{title}</h1>
        {!loading && !error && <span className="field-hint">Найдено: {products.length}</span>}
      </div>

      {isAuth && (
        <div className="filters-bar">
          <input
            className="input"
            type="search"
            placeholder="Поиск по названию и описанию..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />

          <select
            className="select"
            value={categoryId}
            onChange={(event) => onCategoryChange(event.target.value)}
          >
            <option value="all">Все категории</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>

          <select className="select" value={sortBy} onChange={(event) => onSortChange(event.target.value)}>
            <option value="">Без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      )}

      {!isAuth && (
        <div className="notice notice-info">
          <div className="notice-body">
            <span className="notice-icon">ℹ️</span>
            <span>
              Вы просматриваете каталог как гость. Войдите, чтобы пользоваться поиском, фильтрами и
              оформлять заказы.
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="panel">Загрузка...</div>
      ) : error ? (
        <div className="notice notice-error" role="alert">
          <div className="notice-body">
            <span className="notice-icon">⛔</span>
            <div>
              <strong>Не удалось загрузить каталог</strong>
              <div>{error}</div>
            </div>
          </div>
          <button type="button" className="btn" onClick={() => setRetryToken((value) => value + 1)}>
            Повторить
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="panel">Ничего не найдено. Измените условия поиска или фильтры.</div>
      ) : (
        <div className="catalog-list">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
          ))}
        </div>
      )}
    </div>
  );
}
