import { useEffect, useState } from "react";

import Header from "./src/components/Header";
import NoticeBanner from "./src/components/NoticeBanner";
import CatalogPage from "./src/pages/CatalogPage";
import LoginPage from "./src/pages/LoginPage";
import ProductDetailPage from "./src/pages/ProductDetailPage";
import OrdersPage from "./src/pages/OrdersPage";

import { getErrorMessage, login } from "./src/services/api";
import { clearUser, loadUser, saveUser } from "./src/services/storage";
import { ROLE_LABELS } from "./src/utils/format";

const COMPANY_NAME = "ООО «СтепМаркет»";
const CATALOG_TITLE = "Каталог обуви";

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — ${CATALOG_TITLE}`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

export default function App() {
  // Текущий пользователь восстанавливается из localStorage (после F5 не выкидывает на вход)
  const [user, setUser] = useState(loadUser);
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleGoLogin = () => {
    setLoginError("");
    navigateTo("login");
  };

  // POST /api/auth/login { login }
  const handleLogin = async (event) => {
    event.preventDefault();
    if (loginLoading) {
      return;
    }

    const cleanedLogin = loginInput.trim();
    if (!cleanedLogin) {
      setLoginError("Поле «Логин» не может быть пустым. Введите логин пользователя.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      const foundUser = await login(cleanedLogin);
      setUser(foundUser);
      saveUser(foundUser);
      setLoginInput("");
      setScreen("catalog");
      setPrevScreen("catalog");
      setNotice({
        type: "info",
        title: "Вход выполнен",
        message: `Добро пожаловать, ${foundUser.fullName} (${ROLE_LABELS[foundUser.role] || foundUser.role}).`,
      });
    } catch (error) {
      // 404 -> блок с ошибкой под полем ввода (без alert)
      setLoginError(
        error.status === 404
          ? `Пользователь с логином «${cleanedLogin}» не найден.`
          : getErrorMessage(error)
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    clearUser();
    setUser(null);
    setSearch("");
    setCategoryId("all");
    setSortBy("");
    setSelectedProductId(null);
    setScreen("catalog");
    setPrevScreen("catalog");
    setNotice({ type: "info", title: "Выход выполнен", message: "Вы вышли из аккаунта." });
  };

  const handleOpenProduct = (productId) => {
    setSelectedProductId(productId);
    setPrevScreen(screen);
    setScreen("detail");
  };

  return (
    <div>
      <Header
        companyName={COMPANY_NAME}
        user={user}
        onGoCatalog={() => navigateTo("catalog")}
        onGoOrders={() => navigateTo("orders")}
        onGoLogin={handleGoLogin}
        onLogout={handleLogout}
      />

      <main className="container">
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} />

        {/* Экран 1: Авторизация */}
        {screen === "login" && (
          <LoginPage
            loginInput={loginInput}
            onLoginInputChange={setLoginInput}
            onSubmit={handleLogin}
            onBack={handleBack}
            error={loginError}
            loading={loginLoading}
          />
        )}

        {/* Экран 2: Каталог */}
        {screen === "catalog" && (
          <CatalogPage
            title={CATALOG_TITLE}
            user={user}
            search={search}
            categoryId={categoryId}
            sortBy={sortBy}
            onSearchChange={setSearch}
            onCategoryChange={setCategoryId}
            onSortChange={setSortBy}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {/* Экран 3: Карточка товара */}
        {screen === "detail" && selectedProductId !== null && (
          <ProductDetailPage
            key={selectedProductId}
            productId={selectedProductId}
            user={user}
            onGoLogin={handleGoLogin}
            onBack={handleBack}
            onNotice={setNotice}
          />
        )}

        {/* Экран 4: Заказы (все авторизованные) */}
        {screen === "orders" && user && (
          <OrdersPage user={user} onBack={handleBack} onNotice={setNotice} />
        )}
      </main>
    </div>
  );
}
