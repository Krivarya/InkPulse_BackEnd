import { useMemo, useState } from "react";

interface MasterCalendarProps {
  busySlots: { at: string }[];
  isOwner: boolean;
  onBookDate: (date: Date) => void;
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function MasterCalendar({ busySlots, isOwner, onBookDate }: MasterCalendarProps) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }, [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Группируем занятые слоты по YYYY-MM-DD
  const busyByDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const slot of busySlots) {
      const d = new Date(slot.at);
      const key = toDateKey(d);
      const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
      const arr = map.get(key) ?? [];
      arr.push(time);
      map.set(key, arr);
    }
    return map;
  }, [busySlots]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  // Пн=0 .. Вс=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(viewYear, viewMonth, d));

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const canGoNext =
    viewYear < maxDate.getFullYear() ||
    (viewYear === maxDate.getFullYear() && viewMonth < maxDate.getMonth());

  const nextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedKey = selectedDate ? toDateKey(selectedDate) : null;
  const selectedTimes = selectedKey ? busyByDay.get(selectedKey) ?? [] : [];

  return (
    <div className="bg-[#1B1D24] border border-[#2A2D36] rounded-2xl p-4 w-full min-h-[282px] flex flex-col justify-between gap-2 text-white select-none">
      {/* Шапка месяца */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="px-2 py-1 text-[#9747FF] hover:text-white transition-colors text-lg cursor-pointer"
        >
          &lt;
        </button>
        <div className="text-[18px] font-semibold">
          {MONTHS[viewMonth]} {viewYear}
        </div>
        <button
          type="button"
          onClick={nextMonth}
          disabled={!canGoNext}
          className="px-2 py-1 text-[#9747FF] hover:text-white disabled:opacity-30 transition-colors text-lg cursor-pointer disabled:cursor-not-allowed"
        >
          &gt;
        </button>
      </div>

      {/* Дни недели */}
      <div className="grid grid-cols-7 text-center text-xs text-[#777]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">{w}</div>
        ))}
      </div>

      {/* Сетка чисел */}
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {cells.map((date, idx) => {
          if (!date) return <div key={`empty-${idx}`} className="h-8" />;

          const key = toDateKey(date);
          const isDisabled = date < today || date > maxDate;
          const isBusy = busyByDay.has(key);
          const isSelected = selectedKey === key;
          const isToday = toDateKey(today) === key;

          return (
            <button
              key={key}
              type="button"
              disabled={isDisabled}
              onClick={() => setSelectedDate(date)}
              title={isBusy ? `Занято: ${busyByDay.get(key)!.join(", ")}` : "Свободно"}
              className={`h-8 rounded-lg flex flex-col items-center justify-center relative transition-colors ${isDisabled
                  ? "text-[#444] cursor-not-allowed"
                  : isSelected
                    ? "bg-[#9747FF] text-white font-bold cursor-pointer"
                    : isBusy
                      ? "bg-[#553D79]/50 text-white hover:bg-[#553D79] cursor-pointer"
                      : "hover:bg-[#2A2D36] text-white/90 cursor-pointer"
                } ${isToday && !isSelected ? "ring-1 ring-[#9747FF]" : ""}`}
            >
              <span className="leading-none">{date.getDate()}</span>
              {isBusy && (
                <span className="w-1 h-1 rounded-full bg-[#9747FF] mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Нижняя панель выбранной даты */}
      <div className="border-t border-[#2A2D36] pt-2 flex items-center justify-between gap-2 text-xs min-h-[34px]">
        {selectedDate ? (
          <>
            <div className="text-[#ccc] truncate">
              <span className="font-semibold text-white">
                {selectedDate.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}:
              </span>{" "}
              {selectedTimes.length > 0
                ? `занято (${selectedTimes.join(", ")})`
                : "свободно"}
            </div>
            {!isOwner && (
              <button
                type="button"
                onClick={() => onBookDate(selectedDate)}
                className="bg-[#553D79] hover:bg-[#9747FF] text-white px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer flex-shrink-0"
              >
                Записаться
              </button>
            )}
          </>
        ) : (
          <span className="text-[#777]">Выберите дату для записи (фиолетовым отмечены занятые дни)</span>
        )}
      </div>
    </div>
  );
}
