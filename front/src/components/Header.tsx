import "./Header.css";
import logo from "../assets/logo.svg";
import HeaderButton1 from "./HeaderButton1";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Header() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleCabinet = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    navigate(user.accountType === 0 ? "/Cabinet_user" : "/cabinet");
  };

  return (
    <header className="w-full h-[80px] bg-[#121318] flex items-center px-6 lg:px-10 gap-4 lg:gap-8 sticky top-0 z-20">
      <button onClick={() => navigate("/")} className="flex items-center gap-3 shrink-0 cursor-pointer">
        <img src={logo} alt="logo" className="h-12 w-auto" />
        <div className="flex flex-col text-left leading-none">
          <div className="text-[28px] lg:text-[42px] tracking-[8px] lg:tracking-[14px]">INKPULSE</div>
          <div className="text-[12px] lg:text-[16px] tracking-[1.5px] opacity-80 mt-0.5">
            Искусство, которое чувствуется
          </div>
        </div>
      </button>

      <div className="grow" />

      <nav className="flex items-center gap-3 lg:gap-6 shrink-0">
        <button className="HeaderButton px-2 lg:px-4 cursor-pointer" onClick={() => navigate("/masters")}>
          мастера
        </button>
        <button className="HeaderButton px-2 lg:px-4 cursor-pointer" onClick={() => navigate("/designers")}>
          дизайнеры
        </button>
        <button className="HeaderButton px-2 lg:px-4 cursor-pointer" onClick={handleCabinet}>
          личный кабинет
        </button>
        <HeaderButton1 />
      </nav>
    </header>
  );
}

export default Header;
