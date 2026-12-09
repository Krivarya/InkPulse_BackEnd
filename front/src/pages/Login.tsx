import { useState } from "react";
import { useNavigate } from "react-router-dom";
import InputItem from "../components/InputItem";
import Noize1 from "../assets/var1.png";
import { apiLogin } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/Spinner";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    login: "",
    password: ""
  });
  const [errors, setErrors] = useState({
    login: "",
    password: ""
  });
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
    setServerError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors = {
      login: !formData.login ? "Введите логин" : "",
      password: !formData.password ? "Введите пароль" : ""
    };

    if (newErrors.login || newErrors.password) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setServerError("");
    try {
      const data = await apiLogin(formData.login, formData.password);
      login(data.user, data.accessToken, data.refreshToken);
      navigate("/cabinet");
    } catch (err: any) {
      setServerError(err.message || "Неверный логин или пароль");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-[80px] flex items-center justify-center px-4">
      <div className="">
        <img
            className="  absolute flex justify-end -top-50 -right-90 -z-1 scale-50"
            src={Noize1}
            alt="menu"
          ></img>
        <div className="bg-[#121318] max-w-[642px] flex flex-col rounded-2xl p-8 px-[80px] pt-[80px]">
          <h1 className="text-[32px] font-bold text-center text-white -mb-6">
            Вход
          </h1>
          <div className="border my-6 mb-13"></div>
          <form onSubmit={handleSubmit}>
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

            {serverError && (
              <p className="text-red-500 text-sm text-center mb-4">{serverError}</p>
            )}

            <div className="text-right mb-6">
              <a
                href="/error"
                className="text-[24px] text-[#553D79] hover:text-[#9747FF] transition-colors"
              >
                забыли пароль?
              </a>
            </div>

            <div className="flex items-end">
                <div className="grow"></div>
                <button
              type="submit"
              disabled={isLoading}
              className="w-[320px] bg-[#553D79] text-black py-3 rounded-4xl font-semibold 
                       hover:text-white mb-3 flex justify-center items-center gap-2 disabled:opacity-60"
            >
              {isLoading && <Spinner />}
              Войти
            </button>
                </div>
          </form>

          <div className="border my-6 mb-13"></div>

          <div className="text-center gap-5">
            <p className="flex justify-between">
              У Вас нет аккаунта?
              <a
                href="/reg"
                className="text-[#553D79] hover:text-[#9747FF] font-semibold transition-colors"
              >
                Зарегистрироваться
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
