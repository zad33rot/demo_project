// В localStorage хранится только текущий пользователь, чтобы после F5 не выкидывало на вход.
const USER_KEY = "demo_shop_user";

const isStorageAvailable =
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

export function loadUser() {
  if (!isStorageAvailable) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id !== undefined && parsed.login && parsed.role) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn("Не удалось прочитать пользователя из localStorage:", error);
    return null;
  }
}

export function saveUser(user) {
  if (!isStorageAvailable) {
    return;
  }
  try {
    const { id, login, fullName, role } = user;
    window.localStorage.setItem(USER_KEY, JSON.stringify({ id, login, fullName, role }));
  } catch (error) {
    console.warn("Не удалось сохранить пользователя в localStorage:", error);
  }
}

export function clearUser() {
  if (!isStorageAvailable) {
    return;
  }
  window.localStorage.removeItem(USER_KEY);
}
