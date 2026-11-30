// Все запросы к серверу (Express + Sequelize + PostgreSQL) собраны в одном месте.
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const DEFAULT_MESSAGES = {
  400: "Некорректный запрос.",
  401: "Требуется вход в систему. Войдите заново.",
  403: "Недостаточно прав для этого действия.",
  404: "Запрошенные данные не найдены.",
  500: "Ошибка на сервере. Попробуйте позже.",
};

export function getErrorMessage(error) {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Произошла непредвиденная ошибка. Попробуйте ещё раз.";
}

async function request(path, { method = "GET", userId, body, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (userId !== undefined && userId !== null) {
    headers["x-user-id"] = String(userId);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }
    // Сервер выключен, нет сети, CORS и т.п.
    throw new ApiError("Сервер недоступен. Проверьте, что он запущен, и повторите попытку.", 0);
  }

  // Тело может быть пустым или не JSON — тогда data остаётся null
  const data = await response.json().catch(() => null);

  // fetch не бросает ошибку на 400/404/500, поэтому проверяем response.ok сами.
  if (!response.ok) {
    const message =
      data?.message ||
      DEFAULT_MESSAGES[response.status] ||
      `Ошибка запроса (код ${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return data;
}

function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      query.set(key, String(value).trim());
    }
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

// ---- auth ----
export const login = (loginValue) =>
  request("/auth/login", { method: "POST", body: { login: loginValue } });

// ---- каталог ----
export const getCategories = (signal) => request("/categories", { signal });

export const getProducts = ({ search, categoryId, sort } = {}, signal) => {
  // «Все категории» -> categoryId не передаём (ключ "all" отсекаем здесь).
  const params = {
    search,
    categoryId: categoryId === "all" ? "" : categoryId,
    sort,
  };
  return request(`/products${buildQuery(params)}`, { signal });
};

export const getProduct = (id, signal) =>
  request(`/products/${encodeURIComponent(id)}`, { signal });

// ---- заказы (нужен заголовок x-user-id) ----
export const getOrders = (userId, signal) => request("/orders", { userId, signal });

export const createOrder = (userId, { productId, quantity }) =>
  request("/orders", { method: "POST", userId, body: { productId, quantity } });

export const updateOrderStatus = (userId, orderId, status) =>
  request(`/orders/${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    userId,
    body: { status },
  });

export const deleteOrder = (userId, orderId) =>
  request(`/orders/${encodeURIComponent(orderId)}`, { method: "DELETE", userId });
