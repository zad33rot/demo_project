import { useEffect, useState } from "react";
import { deleteOrder, getErrorMessage, getOrders, updateOrderStatus } from "../services/api";
import { getProductTitle } from "../utils/catalogLogic";
import { ROLE_LABELS, STATUS_LABELS, formatDateTime, formatPrice } from "../utils/format";

export default function OrdersPage({ user, onBack, onNotice }) {
  const canManage = user.role === "manager" || user.role === "admin";
  const isAdmin = user.role === "admin";

  const [state, setState] = useState({ status: "loading", orders: [], error: "" });
  const [retryToken, setRetryToken] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [actionError, setActionError] = useState("");

  // GET /api/orders (клиент получит только свои, менеджер и админ — все)
  useEffect(() => {
    const controller = new AbortController();
    getOrders(user.id, controller.signal)
      .then((orders) => setState({ status: "ready", orders, error: "" }))
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setState({ status: "error", orders: [], error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [user.id, retryToken]);

  const handleRetry = () => {
    setState({ status: "loading", orders: [], error: "" });
    setRetryToken((value) => value + 1);
  };

  const replaceOrder = (updated) =>
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => (order.id === updated.id ? updated : order)),
    }));

  // PATCH /api/orders/:id
  const handleChangeStatus = async (order, status) => {
    if (busyId !== null) {
      return;
    }
    setBusyId(order.id);
    setActionError("");
    try {
      const updated = await updateOrderStatus(user.id, order.id, status);
      replaceOrder(updated);
      onNotice({
        type: "info",
        title: status === "cancelled" ? "Заказ отменён" : "Статус обновлён",
        message:
          status === "cancelled"
            ? `Заказ №${order.id} отменён, остаток возвращён в каталог.`
            : `Заказ №${order.id} отмечен как выполненный.`,
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  // DELETE /api/orders/:id
  const handleConfirmDelete = async () => {
    const orderId = pendingDeleteId;
    if (orderId === null || busyId !== null) {
      return;
    }
    setBusyId(orderId);
    setActionError("");
    try {
      await deleteOrder(user.id, orderId);
      setState((prev) => ({ ...prev, orders: prev.orders.filter((order) => order.id !== orderId) }));
      onNotice({ type: "info", title: "Заказ удалён", message: `Заказ №${orderId} удалён.` });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setPendingDeleteId(null);
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-bar">
        <h1>{canManage ? `Управление заказами (${ROLE_LABELS[user.role]})` : "Мои заказы"}</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      {actionError && (
        <div className="notice notice-error" role="alert">
          <div className="notice-body">
            <span className="notice-icon">⛔</span>
            <span>{actionError}</span>
          </div>
          <button type="button" className="btn" onClick={() => setActionError("")}>
            Закрыть
          </button>
        </div>
      )}

      {pendingDeleteId !== null && (
        <div className="notice notice-warning">
          <div className="notice-body">
            <span className="notice-icon">⚠️</span>
            <span>Удалить заказ №{pendingDeleteId}? Операция необратима.</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirmDelete}
              disabled={busyId !== null}
            >
              {busyId !== null ? "Загрузка..." : "Да, удалить"}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setPendingDeleteId(null)}
              disabled={busyId !== null}
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {state.status === "loading" && <div className="panel">Загрузка...</div>}

      {state.status === "error" && (
        <div className="notice notice-error" role="alert">
          <div className="notice-body">
            <span className="notice-icon">⛔</span>
            <div>
              <strong>Не удалось загрузить заказы</strong>
              <div>{state.error}</div>
            </div>
          </div>
          <button type="button" className="btn" onClick={handleRetry}>
            Повторить
          </button>
        </div>
      )}

      {state.status === "ready" &&
        (state.orders.length === 0 ? (
          <div className="panel">Заказов пока нет.</div>
        ) : (
          <div className="panel" style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Дата</th>
                  <th>Клиент</th>
                  <th>Товар</th>
                  <th>Кол-во</th>
                  <th>Сумма</th>
                  <th>Статус</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {state.orders.map((order) => {
                  const isBusy = busyId === order.id;
                  const canCancel = order.status !== "cancelled";
                  const canComplete = canManage && order.status === "new";
                  return (
                    <tr key={order.id}>
                      <td>{order.id}</td>
                      <td>{formatDateTime(order.createdAt)}</td>
                      <td>{order.user?.fullName || "—"}</td>
                      <td>{order.product ? getProductTitle(order.product) : "Товар удалён"}</td>
                      <td>{order.quantity}</td>
                      <td>{formatPrice(order.totalPrice)}</td>
                      <td>
                        <span className={`status-badge status-${order.status}`} title={order.status}>
                          {STATUS_LABELS[order.status] || order.status}
                        </span>
                      </td>
                      <td>
                        <div className="order-actions">
                          {canComplete && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={busyId !== null}
                              onClick={() => handleChangeStatus(order, "completed")}
                            >
                              {isBusy ? "Загрузка..." : "Выполнен"}
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              className="btn"
                              disabled={busyId !== null}
                              onClick={() => handleChangeStatus(order, "cancelled")}
                            >
                              {isBusy ? "Загрузка..." : "Отменить"}
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={busyId !== null}
                              onClick={() => setPendingDeleteId(order.id)}
                            >
                              Удалить
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
    </div>
  );
}
