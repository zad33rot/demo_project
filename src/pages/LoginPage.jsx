export default function LoginPage({ loginInput, onLoginInputChange, onSubmit, onBack, error, loading }) {
  return (
    <div className="panel login-box">
      <div className="page-bar">
        <h1>Вход в систему</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <form onSubmit={onSubmit}>
        <label htmlFor="login-input">
          <strong>Логин пользователя:</strong>
        </label>
        <input
          id="login-input"
          className="input"
          value={loginInput}
          onChange={(event) => onLoginInputChange(event.target.value)}
          placeholder="Например: client1, manager1, admin1"
          autoComplete="username"
          disabled={loading}
        />

        {error && (
          <div className="notice notice-error" role="alert" style={{ marginTop: 12 }}>
            <div className="notice-body">
              <span className="notice-icon">⛔</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 12 }}
          disabled={loading}
        >
          {loading ? "Загрузка..." : "Войти"}
        </button>
      </form>

      <div className="field-hint" style={{ marginTop: 16 }}>
        Тестовые учётные записи (из seed.js):
      </div>
      <div className="hint-logins">
        <span className="field-hint">
          <code>client1</code> — Клиент
        </span>
        <span className="field-hint">
          <code>client2</code> — Клиент
        </span>
        <span className="field-hint">
          <code>manager1</code> — Менеджер
        </span>
        <span className="field-hint">
          <code>admin1</code> — Администратор
        </span>
      </div>
    </div>
  );
}
