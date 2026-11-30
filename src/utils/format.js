export const ROLE_LABELS = {
  client: "Клиент",
  manager: "Менеджер",
  admin: "Администратор",
};

export const STATUS_LABELS = {
  new: "Новый",
  completed: "Выполнен",
  cancelled: "Отменён",
};

export function formatPrice(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return "—";
  }
  return `${number.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
}

export function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
