export function AccountPreview({
  register,
  owner,
}: {
  register: boolean;
  owner: boolean;
}) {
  return (
    <div className="wrap panel slim">
      <h1>{register ? "Регистрация" : "Вход"}</h1>
      <p>Предпросмотр. Авторизация ещё не подключена.</p>
      <div className="formgrid">
        {register && (
          <div className="pick">
            {["Игрок", "Владелец клуба"].map((r, i) => (
              <label key={r}>
                <input
                  type="radio"
                  name="role"
                  defaultChecked={i === Number(owner)}
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        )}
        <label>
          Почта
          <input disabled type="email" />
        </label>
        <label>
          Пароль
          <input disabled type="password" />
        </label>
        <button disabled className="btn">
          {register ? "Создать аккаунт" : "Войти"}
        </button>
        <a className="inline" href={register ? "/login" : "/register"}>
          {register ? "Уже есть аккаунт" : "Регистрация"}
        </a>
      </div>
    </div>
  );
}
