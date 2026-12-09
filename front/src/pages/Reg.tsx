import { useState } from "react";
import { useNavigate } from "react-router-dom";
import InputItem from "../components/InputItem";
import Noize1 from "../assets/var1.png";
import { apiRegister, type AccountType } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/Spinner";

type Option = {
  label: string;
  value: string;
  accountType: AccountType;
};

function Reg() {
  const [value, setValue] = useState<boolean>(false);
  const [role, setRole] = useState("master");
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    login: "",
    password: "",
    password2: "",
    email: "",
  });

  const [errors, setErrors] = useState({
    login: "",
    password: "",
    password2: "",
    email: "",
  });

  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setServerError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors = {
      login: !formData.login ? "Введите логин" : "",
      password: !formData.password ? "Введите пароль" : "",
      password2: !formData.password2
        ? "Введите пароль"
        : formData.password !== formData.password2
        ? "Пароли не совпадают"
        : "",
      email: !formData.email ? "Введите e-mail" : "",
    };

    if (newErrors.login || newErrors.password || newErrors.password2 || newErrors.email) {
      setErrors(newErrors);
      return;
    }

    // Переходим к выбору роли
    setValue(true);
  };

  const roleOptions: Option[] = [
    { label: "Мастер", value: "master", accountType: 1 },
    { label: "Дизайнер", value: "designer", accountType: 2 },
    { label: "Любитель татуировок", value: "tattoo_lover", accountType: 0 },
  ];

  const handleRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = roleOptions.find((o) => o.value === role)!;

    setIsLoading(true);
    setServerError("");
    try {
      const data = await apiRegister(
        formData.login,
        formData.email,
        formData.password,
        chosen.accountType
      );
      login(data.user, data.accessToken, data.refreshToken);
      navigate("/cabinet");
    } catch (err: any) {
      setServerError(err.message || "Ошибка регистрации");
      setValue(false); // Вернуться к форме
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="pt-[80px] flex items-center justify-center px-4">
        <div>
          <img
            className="absolute flex justify-end -top-50 -right-90 -z-1 scale-50"
            src={Noize1}
            alt="menu"
          />

          <div className="bg-[#121318] max-w-[642px] flex flex-col rounded-2xl p-8 px-[80px] pt-[80px]">
            <h1 className="text-[32px] font-bold text-center text-white -mb-6">
              Регистрация
            </h1>

            <div className="border my-6 mb-13"></div>

            {!value ? (
              <form className="" onSubmit={handleSubmit}>
                <div className="flex flex-row items-center gap-20 mb-5">
                  <div className="w-[115px]">логин</div>
                  <InputItem
                    name="login"
                    label="логин"
                    type="text"
                    value={formData.login}
                    onChange={handleChange}
                    required
                    error={errors.login}
                  />
                </div>

                <div className="flex flex-row items-center gap-20 mb-5">
                  <div className="w-[115px]">e-mail</div>
                  <InputItem
                    name="email"
                    label="e-mail"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    error={errors.email}
                  />
                </div>

                <div className="flex flex-row items-center gap-20 mb-5">
                  <div className="w-[115px]">пароль</div>
                  <InputItem
                    name="password"
                    label="пароль"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    error={errors.password}
                  />
                </div>

                <div className="flex flex-row items-center gap-20 mb-5">
                  <div className="w-[80px]">повторите пароль</div>
                  <InputItem
                    name="password2"
                    label="повторите пароль"
                    type="password"
                    value={formData.password2}
                    onChange={handleChange}
                    required
                    error={errors.password2}
                  />
                </div>

                {serverError && (
                  <p className="text-red-500 text-sm text-center mb-4">{serverError}</p>
                )}

                <div className="flex items-end">
                  <div className="grow"></div>
                  <button
                    type="submit"
                    className="w-[320px] bg-[#553D79] text-black py-3 rounded-4xl font-semibold hover:text-white mb-3 flex justify-center"
                  >
                    Зарегестрироваться
                  </button>
                </div>
              </form>
            ) : (
              <form className="" onSubmit={handleRoleSubmit}>
                <div className="flex flex-col gap-4 mb-8 justify-center">
                  <h2 className="text-[24px] font-semibold">
                    Выберите роль
                  </h2>

                  {roleOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-4 border rounded-2xl px-5 py-4 cursor-pointer transition-all ${
                        role === option.value
                          ? "border-[#553D79] bg-[#1B1D24]"
                          : "border-[#2A2D36]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={role === option.value}
                        onChange={() => setRole(option.value)}
                        className="w-5 h-5 accent-[#9747FF]"
                      />
                      <span className="text-[24px]">{option.label}</span>
                    </label>
                  ))}
                </div>

                {serverError && (
                  <p className="text-red-500 text-sm text-center mb-4">{serverError}</p>
                )}

                <div className="flex items-center justify-center">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-[320px] bg-[#553D79] text-black py-3 rounded-4xl font-semibold hover:text-white mb-3 flex justify-center items-center gap-2 disabled:opacity-60"
                  >
                    {isLoading && <Spinner />}
                    Продолжить
                  </button>
                </div>
              </form>
            )}

            <div className="border my-6 mb-5"></div>

            <div className="text-center text-[19px]">
              <p>
                Отправляя свои данные, вы соглашаетесь с
                <a
                  href="/error"
                  className="hover:text-[#553D79] font-semibold transition-colors"
                >
                  Политикой конфиденциальности
                </a>
                и даете свое Согласие на обработку персональных данных.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Reg;
