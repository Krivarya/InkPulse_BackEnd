import { useNavigate } from "react-router-dom";
import Noize1 from "../assets/var1.png";
import Kitty from "../assets/Kitty.png";

function Error() {
  const navigate = useNavigate();

  return (
    <div className="px-6 py-[100px] flex items-center justify-center relative">
      <img
        className="absolute -top-40 -right-80 -z-10 scale-50 pointer-events-none"
        src={Noize1}
        alt=""
      />
      <div className="relative bg-[#121318] rounded-2xl w-full max-w-[642px] p-10 lg:p-16 overflow-hidden">
        <img
          className="absolute right-4 bottom-2 w-40 lg:w-52 opacity-80 pointer-events-none"
          src={Kitty}
          alt="kotik"
        />
        <div className="flex flex-col gap-20 justify-center relative z-10">
          <div className="text-[26px] lg:text-[32px] max-w-[440px]">
            Ну тут наши полномочия всё, попробуйте помочь себе сами
          </div>
          <div className="flex flex-row items-center gap-3">
            <button className="HeaderButton cursor-pointer" onClick={() => navigate(-1)}>
              <svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="2.4em" viewBox="0 0 12 24">
                <path d="M0 0h12v24H0z" fill="none" />
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="m3.343 12l7.071 7.071L9 20.485l-7.778-7.778a1 1 0 0 1 0-1.414L9 3.515l1.414 1.414z"
                />
              </svg>
            </button>
            <div className="text-[18px]">
              <p>Ладно, не огорчайтесь,</p>
              <p>вернитесь на прошлую страницу</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Error;
