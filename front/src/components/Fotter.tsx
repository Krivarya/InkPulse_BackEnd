import "./Header.css";
import logo from "../assets/logo.svg";
import { useNavigate } from "react-router-dom";

function Footer({ children }: { children?: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <footer className="w-full h-[80px] bg-[#121318] relative flex items-center px-6 lg:px-10 gap-4 lg:gap-8 overflow-hidden">
      {children}
      <button className="HeaderButton shrink-0 cursor-pointer" onClick={() => navigate("/error")}>
        <svg xmlns="http://www.w3.org/2000/svg" width="1.8em" height="1.8em" viewBox="0 0 24 24">
          <path d="M0 0h24v24H0z" fill="none" />
          <path
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M21 5L2 12.5l7 1M21 5l-2.5 15L9 13.5M21 5L9 13.5m0 0V19l3.249-3.277"
          />
        </svg>
      </button>

      <button className="HeaderButton px-2 lg:px-4 text-base lg:text-[22px] shrink-0 cursor-pointer" onClick={() => navigate("/error")}>
        обратная связь +8 800 555 35 35
      </button>

      <div className="grow" />

      <button onClick={() => navigate("/")} className="flex items-center gap-3 shrink-0 cursor-pointer">
        <img src={logo} alt="logo" className="h-12 w-auto" />
        <div className="flex flex-col text-left leading-none">
          <div className="text-[28px] lg:text-[42px] tracking-[8px] lg:tracking-[14px]">INKPULSE</div>
          <div className="text-[12px] lg:text-[16px] tracking-[1.5px] opacity-80 mt-0.5">
            Искусство, которое чувствуется
          </div>
        </div>
      </button>
    </footer>
  );
}

export default Footer;
