import MainMenuPic from "../assets/MainMenuPic.svg";
import Menu_pic_1 from "../assets/main_page1.svg";
import Menu_pic_2 from "../assets/main_page2.svg";
import Menu_pic_3 from "../assets/main_page3.svg";
import Noize1 from "../assets/var1.png";
import "../App.css";
import "../components/Button.css";
import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();
  const scrollDown = () => {
    window.scrollBy({ top: 750, behavior: "smooth" });
  };

  return (
    <>
      <div className="relative flex items-center justify-center w-full overflow-hidden">
        <img className="w-full object-cover min-h-[420px] max-h-[82vh]" src={MainMenuPic} alt="menu" />
        <img
          className="absolute -bottom-60 -right-50 z-0 scale-50 pointer-events-none"
          src={Noize1}
          alt=""
        />

        <div className="absolute inset-0 flex items-center justify-center flex-col text-center px-6 gap-4 z-10">
          <div className="text-xl lg:text-[30px] tracking-[1px]">
            найди своего мастера и дизайнера
          </div>
          <div className="text-5xl lg:text-[90px] font-bold tracking-[14px] lg:tracking-[36px] leading-none">
            INKPULSE
          </div>
          <button
            className="mt-4 border-2 px-14 lg:px-20 py-3 lg:py-4 text-xl lg:text-[28px] transition-transform duration-300 hover:scale-105 cursor-pointer"
            onClick={scrollDown}
          >
            перейти
          </button>
        </div>
      </div>

      <div className="py-[70px] px-6 lg:px-10 flex flex-col gap-[70px] items-center max-w-[1360px] mx-auto w-full">
        <div className="border-2 w-full rounded-[19px] grid grid-cols-1 lg:grid-cols-12 items-center gap-6 p-6 lg:p-10 bg-[#121318]/40">
          <div className="lg:col-span-7 text-xl lg:text-[28px] leading-relaxed flex flex-col gap-4">
            <p>
              Вы заинтересованы в тату? Пытаетесь найти проверенного мастера в
              вашем городе или дизайнера, который создаст эскиз лично для Вас?
            </p>
            <p>
              INKPULSE — сайт, который Вам нужен! Мы собрали множество мастеров
              и дизайнеров на любой вкус, здесь Вы обязательно найдете то, что
              вам нужно!
            </p>
          </div>
          <div className="lg:col-span-5 flex justify-center">
            <img className="w-full max-w-[460px] h-auto" src={Menu_pic_1} alt="about" />
          </div>
        </div>

        <div className="relative w-full">
          <p className="text-3xl lg:text-[44px] px-4 lg:px-10 mb-2">мастера</p>
          <div className="relative w-full overflow-hidden rounded-2xl">
            <img className="w-full h-auto object-cover" src={Menu_pic_2} alt="masters" />
            <div className="inset-0 absolute flex flex-col justify-between p-8 lg:p-14">
              <div className="max-w-[560px] text-2xl lg:text-[42px] leading-tight">
                ВЫ РЕШИЛИСЬ НА ТАТУ И ИЩЕТЕ МАСТЕРА?
              </div>
              <div className="max-w-[620px] self-end text-right text-xl lg:text-[34px] leading-snug">
                изучайте портфолио мастеров и удобно записывайтесь на сеанс
              </div>
              <button
                className="Button_1 border self-end cursor-pointer"
                onClick={() => navigate("/masters")}
              >
                перейти
              </button>
            </div>
          </div>
        </div>

        <div className="relative w-full">
          <p className="text-3xl lg:text-[44px] px-4 lg:px-10 mb-2">дизайнеры</p>
          <div className="relative w-full overflow-hidden rounded-2xl">
            <img className="w-full h-auto object-cover" src={Menu_pic_3} alt="designers" />
            <div className="inset-0 absolute flex flex-col justify-between p-8 lg:p-14">
              <div className="max-w-[560px] text-2xl lg:text-[42px] leading-tight">
                ВАМ НУЖЕН ЭСКИЗ, КОТОРЫЙ ВЫ ХОТИТЕ НАБИТЬ?
              </div>
              <div className="max-w-[620px] self-end text-right text-xl lg:text-[34px] leading-snug">
                изучайте портфолио дизайнеров и заказывайте индивидуальные эскизы
              </div>
              <button
                className="Button_1 border self-end cursor-pointer"
                onClick={() => navigate("/designers")}
              >
                перейти
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Home;
