import Noize1 from "../assets/var1.png";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";

function Cabinet_user() {
  const navigate = useNavigate();
  const { user, logout, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) { navigate("/login"); return; }
    // Мастера и дизайнеры — в обычный кабинет
    if (user.accountType !== 0) { navigate("/cabinet"); return; }
  }, [user, isLoading, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (isLoading || !user) return null;

  return (
    <div className="relative flex items-center justify-center px-6 lg:px-10 pt-[80px] pb-16">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt="menu"
      />
      <div className="bg-[#121318] rounded-2xl flex flex-col w-full max-w-[1120px] gap-6 p-6 lg:p-8">
        <div className=" flex flex-row gap-5">
          <div className=" flex flex-col justify-center items-center gap-5">
            <div className="border h-[173px] w-[173px] flex items-center justify-center">
              <span className="opacity-40">avatar</span>
            </div>
          </div>
          <div className=" flex flex-col w-full gap-1">
            <div className="text-[32px]">{user.name}</div>
            <div>{user.email}</div>
            <div className="border h-0"></div>
            <div>Найдите своего мастера!</div>
          </div>
        </div>

        <div className="flex w-full">
          <button
            className="Button_3 top-5 mt-5 py-1 text-sm z-10"
            onClick={handleLogout}
          >
            Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
}

export default Cabinet_user;
