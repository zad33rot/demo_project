import { Component } from "react";

// Защита от белого экрана: если компонент упал при рендере, показываем сообщение.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Ошибка интерфейса:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container">
          <div className="notice notice-error">
            <div className="notice-body">
              <span className="notice-icon">⛔</span>
              <div>
                <strong>Что-то пошло не так</strong>
                <div>Произошла ошибка в интерфейсе. Обновите страницу (F5).</div>
              </div>
            </div>
            <button type="button" className="btn" onClick={() => window.location.reload()}>
              Обновить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
