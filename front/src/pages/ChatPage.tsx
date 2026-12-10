import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as signalR from "@microsoft/signalr";
import Noize1 from "../assets/var1.png";
import Noize2 from "../assets/var2.png";
import { useAuth } from "../context/AuthContext";
import {
  BASE_URL,
  TokenStore,
  apiCreateBooking,
  apiGetChatMessages,
  apiGetMasterBusySlots,
  apiGetMyChats,
  apiGetProfile,
  apiSendChatMessage,
  type ChatDto,
  type MessageDto,
  type ProfileDto,
} from "../api/api";
import { Avatar } from "../components/Avatar";
import { LoadingScreen } from "../components/Spinner";

function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const chatId = Number(id);
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [chat, setChat] = useState<ChatDto | null>(null);
  const [partner, setPartner] = useState<ProfileDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Форма создания записи (только для мастера)
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [busyDates, setBusyDates] = useState<Set<string>>(new Set());
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600_000);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600_000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [bookingTime, setBookingTime] = useState("14:00");
  const [bookingDesc, setBookingDesc] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingNotice, setBookingNotice] = useState("");

  const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const MONTHS = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
  ];

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const maxDate = new Date(todayStart);
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  const canGoNextMonth =
    calMonth.year < maxDate.getFullYear() ||
    (calMonth.year === maxDate.getFullYear() && calMonth.month < maxDate.getMonth());

  const toDateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const calCells = (() => {
    const first = new Date(calMonth.year, calMonth.month, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const list: (Date | null)[] = [];
    for (let i = 0; i < offset; i++) list.push(null);
    for (let d = 1; d <= days; d++) list.push(new Date(calMonth.year, calMonth.month, d));
    return list;
  })();

  const formattedBookingDate = new Date(`${bookingDate}T00:00:00`).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    weekday: "short",
  });

  const timeOptions = Array.from({ length: 13 }, (_, i) => {
    const h = String(9 + i).padStart(2, "0"); // 09:00 .. 21:00
    return `${h}:00`;
  });

  const hubRef = useRef<signalR.HubConnection | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    if (!chatId || Number.isNaN(chatId)) {
      navigate("/chats");
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const [myChats, msgs] = await Promise.all([
          apiGetMyChats(),
          apiGetChatMessages(chatId),
        ]);

        if (cancelled) return;

        const currentChat = myChats.find((c) => c.id === chatId) ?? null;
        if (!currentChat) {
          setError("Чат не найден");
          setLoading(false);
          return;
        }

        setChat(currentChat);
        setMessages(msgs);

        if (currentChat.masterId === user.id) {
          apiGetMasterBusySlots(currentChat.masterId)
            .then((slots) => {
              if (!cancelled) {
                setBusyDates(new Set(slots.map((s) => toDateKey(new Date(s.at)))));
              }
            })
            .catch(() => { });
        }

        const partnerId =
          currentChat.masterId === user.id ? currentChat.clientId : currentChat.masterId;
        apiGetProfile(partnerId).then((p) => !cancelled && setPartner(p)).catch(() => { });

        // Подключаем SignalR (WebSocket)
        const connection = new signalR.HubConnectionBuilder()
          .withUrl(`${BASE_URL}/hubs/chat`, {
            accessTokenFactory: () => TokenStore.getAccess() || "",
          })
          .withAutomaticReconnect()
          .build();

        connection.on("NewMessage", (msg: MessageDto) => {
          if (msg.chatId !== chatId) return;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        });

        await connection.start();
        await connection.invoke("JoinChat", chatId);
        hubRef.current = connection;
      } catch (err: any) {
        if (!cancelled) setError(err.message || "Ошибка загрузки чата");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
      hubRef.current?.stop().catch(() => { });
      hubRef.current = null;
    };
  }, [chatId, user, authLoading, navigate]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError("");
    try {
      if (hubRef.current?.state === signalR.HubConnectionState.Connected) {
        await hubRef.current.invoke("SendMessage", chatId, trimmed);
      } else {
        const msg = await apiSendChatMessage(chatId, trimmed);
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      setText("");
    } catch (err: any) {
      setError(err.message || "Не удалось отправить сообщение");
    } finally {
      setSending(false);
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chat || !bookingDate || !bookingTime || !bookingDesc.trim()) return;

    setBookingBusy(true);
    setError("");
    setBookingNotice("");
    try {
      const isoAt = new Date(`${bookingDate}T${bookingTime}:00`).toISOString();
      await apiCreateBooking(chat.id, chat.clientId, isoAt, bookingDesc.trim());
      setShowBookingForm(false);
      setBookingDesc("");
      setBookingNotice("Запись создана!");

      const formatted = new Date(isoAt).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const infoText = `Создана запись на ${formatted}: ${bookingDesc.trim()}`;
      if (hubRef.current?.state === signalR.HubConnectionState.Connected) {
        await hubRef.current.invoke("SendMessage", chatId, infoText);
      } else {
        const msg = await apiSendChatMessage(chatId, infoText);
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    } catch (err: any) {
      setError(err.message || "Не удалось создать запись");
    } finally {
      setBookingBusy(false);
    }
  };

  if (authLoading || loading) {
    return <LoadingScreen />;
  }

  if (!user) return null;

  const isMasterInChat = chat !== null && user.accountType !== 0 && chat.masterId === user.id;
  const partnerName = partner?.user.name ?? (chat ? `Пользователь #${chat.masterId === user.id ? chat.clientId : chat.masterId}` : "");

  return (
    <div className="relative py-[70px] flex items-center justify-center px-4">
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

      <div className="flex items-start gap-6 w-full max-w-[820px]">
        <button
          onClick={() => navigate("/chats")}
          className="text-[#9747FF] hover:text-white text-[36px] leading-none pt-6 transition-colors cursor-pointer"
          title="К списку чатов"
        >
          &lt;
        </button>

        <div className="bg-[#121318] flex-1 rounded-2xl p-6 flex flex-col gap-5 min-h-[540px] max-h-[75vh]">
          {/* Шапка диалога */}
          <div className="flex items-center gap-4">
            <Avatar src={partner?.avatarBase64} size={56} isEditable={false} />
            <button
              onClick={() => partner && navigate(`/profile/${partner.userId}`)}
              className="text-white text-[22px] font-semibold hover:text-[#9747FF] transition-colors cursor-pointer"
            >
              @{partnerName}
            </button>
            <div className="flex-1 border-t border-[#555]/60 ml-2" />
          </div>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          {bookingNotice && <p className="text-green-400 text-sm text-center">{bookingNotice}</p>}

          {/* Лента сообщений */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
            {messages.length === 0 && (
              <div className="text-center text-[#777] my-auto text-sm">
                Напишите первое сообщение, чтобы договориться о сеансе
              </div>
            )}

            {messages.map((msg) => {
              if (msg.type === 1) {
                return (
                  <div
                    key={msg.id}
                    className="self-center my-2 bg-[#1B1D24] border border-[#9747FF]/60 rounded-2xl px-5 py-3 text-center max-w-[85%]"
                  >
                    <p className="text-sm text-white/90">{msg.text}</p>
                    {chat && user.id === chat.clientId && (
                      <button
                        onClick={() =>
                          navigate(
                            `/profile/${chat.masterId}${msg.bookingId ? `?bookingId=${msg.bookingId}` : ""}`
                          )
                        }
                        className="mt-2 text-sm text-[#9747FF] hover:text-white underline cursor-pointer"
                      >
                        Оставить отзыв →
                      </button>
                    )}
                  </div>
                );
              }

              if (msg.senderId === null) {
                return (
                  <div
                    key={msg.id}
                    className="self-center my-1 bg-[#1B1D24] border border-[#2A2D36] rounded-full px-4 py-1.5 text-xs text-[#bbb] text-center max-w-[85%]"
                  >
                    {msg.text}
                  </div>
                );
              }

              const isOwn = msg.senderId === user.id;
              return (
                <div
                  key={msg.id}
                  className={`max-w-[75%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed break-words ${isOwn
                      ? "self-end bg-[#22242E] text-white"
                      : "self-start bg-[#553D79] text-white"
                    }`}
                >
                  <div>{msg.text}</div>
                  <div className="text-[11px] opacity-50 text-right mt-1">
                    {new Date(msg.createdAt).toLocaleTimeString("ru-RU", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Форма создания записи для мастера */}
          {isMasterInChat && showBookingForm && (
            <form
              onSubmit={handleCreateBooking}
              className="bg-[#1B1D24] border border-[#2A2D36] rounded-2xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Новая запись для клиента</span>
                <button
                  type="button"
                  onClick={() => setShowBookingForm(false)}
                  className="text-xs text-[#888] hover:text-white cursor-pointer"
                >
                  закрыть
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 relative">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCalendar((v) => !v)}
                    className="bg-[#121318] border border-[#2A2D36] hover:border-[#9747FF] text-white rounded-xl px-3 py-2 text-sm cursor-pointer flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>{formattedBookingDate}</span>
                  </button>

                  {showCalendar && (
                    <div className="absolute bottom-full left-0 mb-2 z-30 bg-[#121318] border border-[#2A2D36] rounded-2xl p-3 shadow-2xl w-[270px] select-none">
                      <div className="flex items-center justify-between mb-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCalMonth((m) =>
                              m.month === 0
                                ? { year: m.year - 1, month: 11 }
                                : { year: m.year, month: m.month - 1 }
                            )
                          }
                          className="px-2 py-0.5 text-[#9747FF] hover:text-white cursor-pointer"
                        >
                          &lt;
                        </button>
                        <span className="text-sm font-semibold text-white">
                          {MONTHS[calMonth.month]} {calMonth.year}
                        </span>
                        <button
                          type="button"
                          disabled={!canGoNextMonth}
                          onClick={() =>
                            setCalMonth((m) =>
                              m.month === 11
                                ? { year: m.year + 1, month: 0 }
                                : { year: m.year, month: m.month + 1 }
                            )
                          }
                          className="px-2 py-0.5 text-[#9747FF] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          &gt;
                        </button>
                      </div>

                      <div className="grid grid-cols-7 text-center text-[11px] text-[#777] mb-1">
                        {WEEKDAYS.map((w) => (
                          <div key={w}>{w}</div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-xs">
                        {calCells.map((d, idx) => {
                          if (!d) return <div key={`e-${idx}`} className="h-7" />;
                          const key = toDateKey(d);
                          const isDisabled = d < todayStart || d > maxDate;
                          const isSelected = key === bookingDate;
                          const isBusy = busyDates.has(key);

                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                setBookingDate(key);
                                setShowCalendar(false);
                              }}
                              className={`h-7 rounded-lg flex flex-col items-center justify-center transition-colors ${isDisabled
                                  ? "text-[#444] cursor-not-allowed"
                                  : isSelected
                                    ? "bg-[#9747FF] text-white font-bold cursor-pointer"
                                    : isBusy
                                      ? "bg-[#553D79]/50 text-white hover:bg-[#553D79] cursor-pointer"
                                      : "text-white hover:bg-[#2A2D36] cursor-pointer"
                                }`}
                            >
                              <span className="leading-none">{d.getDate()}</span>
                              {isBusy && (
                                <span className="w-1 h-1 rounded-full bg-[#9747FF] mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="bg-[#121318] border border-[#2A2D36] focus:border-[#9747FF] outline-none text-white rounded-xl px-3 py-2 text-sm cursor-pointer"
                >
                  {timeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={bookingDesc}
                  onChange={(e) => setBookingDesc(e.target.value)}
                  placeholder="Описание сеанса (например: Эскиз дракона, предплечье)"
                  required
                  minLength={2}
                  className="flex-1 bg-[#121318] border border-[#2A2D36] focus:border-[#9747FF] outline-none text-white placeholder:text-[#777] rounded-xl px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="bg-[#553D79] hover:bg-[#9747FF] text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {bookingBusy ? "..." : "Создать"}
                </button>
              </div>
            </form>
          )}

          {/* Поле ввода и кнопка отправки */}
          <form onSubmit={handleSend} className="flex items-center gap-3 pt-1">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Сообщение"
              className="flex-1 bg-white text-black placeholder:text-[#777] rounded-full px-5 py-2.5 text-[16px] outline-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="w-10 h-10 rounded-full bg-[#553D79] hover:bg-[#9747FF] text-white flex items-center justify-center text-lg font-bold transition-colors disabled:opacity-50 cursor-pointer flex-shrink-0"
              title="Отправить"
            >
              ↑
            </button>
          </form>

          {isMasterInChat && !showBookingForm && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowBookingForm(true)}
                className="text-sm text-[#9747FF] hover:text-white transition-colors cursor-pointer"
              >
                + Открыть запись
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatPage;
