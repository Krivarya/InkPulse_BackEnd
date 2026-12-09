import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Noize1 from "../assets/var1.png";
import Noize2 from "../assets/var2.png";
import Kitty from "../assets/Kitty.png";

interface FaqItem {
  question: string;
  answer: string[];
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Как с нами связаться?",
    answer: [
      "— Вы можете найти нас в наших соцсетях:",
      "WhatsApp: +8 800 555 35 35",
      "TikTok: @INKPULSE",
      "Telegram: //t.me/Inkpulse",
      "Gmail: Inkpulse@gmail.com",
      "Или по номеру горячей линии: +8 800 555 35 35",
    ],
  },
  {
    question: "Сколько стоит тату?",
    answer: [
      "— Цена татуировки зависит от нескольких факторов: размер, место нанесения и детализация. Но все же примерную стоимость татуировки я могу тебе сказать.",
    ],
  },
  {
    question: "Тату, это больно?",
    answer: [
      "— Боль зависит от места нанесения, и от твоего физического и психологического состояния. Самые больные места для тату - те, где кожа близко примыкает к суставу или кости (локоть, тыльная сторона ладони, лопатки, колено, подреберье, стопы), железистые ткани (подмышка, грудь), голова и шея, а также участки кожи возле и на интимных зонах.",
    ],
  },
  {
    question: "Будет ли нужна коррекция?",
    answer: [
      "— С помощью коррекции можно восполнить потерю пигмента после заживления и доработать насыщенность. Итог заживления зависит от множества факторов, таких как: место нанесения, уход за татуировкой, особенности кожи, состояние здоровья и т.д. Коррекцию можно проводить после полного заживления татуировки, на заживление уходит 28-30 дней.",
    ],
  },
  {
    question: "Противопоказания к тату",
    answer: [
      "— Болезни плохой свертываемости крови; Тяжелые вирусные, онкологические и острые воспалительные заболевания; Нарушение иммунитета; Эпилепсия; Сахарный диабет 1 типа или тяжелое течение диабета 2 типа; Воспалительные и аллергические заболевания кожи, простудные заболевания.",
    ],
  },
];

function Questions() {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="relative py-[80px] px-6 flex items-start justify-center min-h-[75vh]">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt=""
      />
      <img
        className="absolute -bottom-30 -left-80 -z-1 scale-50 pointer-events-none"
        src={Noize2}
        alt=""
      />
      <img
        className="hidden lg:block absolute right-16 bottom-4 w-48 opacity-75 -z-1 pointer-events-none"
        src={Kitty}
        alt=""
      />

      <div className="flex items-start gap-6 w-full max-w-[780px]">
        <button
          onClick={() => navigate(-1)}
          className="text-[#9747FF] hover:text-white text-[36px] leading-none pt-1 transition-colors cursor-pointer"
          title="Назад"
        >
          &lt;
        </button>

        <div className="flex-1 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <h1 className="text-[26px] lg:text-[30px] text-white shrink-0">
              Часто задаваемые вопросы
            </h1>
            <div className="flex-1 border-t border-white/70" />
          </div>

          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.question}
                  className={`rounded-lg transition-colors overflow-hidden ${
                    isOpen ? "bg-[#291D3D]" : "bg-[#121318]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span
                      className={`text-[20px] lg:text-[22px] transition-colors ${
                        isOpen
                          ? "text-[#9747FF]"
                          : "text-[#6D4FA1] group-hover:text-[#9747FF]"
                      }`}
                    >
                      {item.question}
                    </span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#6D4FA1"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 stroke-[#9747FF]" : ""
                      }`}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-[17px] lg:text-[18px] text-white/95 leading-relaxed flex flex-col gap-1">
                      {item.answer.map((line, lineIdx) => (
                        <p key={lineIdx}>{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Questions;
