import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Noize1 from "../assets/var1.png";
import Noize2 from "../assets/var2.png";
import { useAuth } from "../context/AuthContext";
import {
  apiCancelBooking,
  apiCompleteBooking,
  apiGetMyBookings,
  apiGetProfile,
  type BookingDto,
  type ProfileDto,
} from "../api/api";
import { LoadingScreen, Spinner } from "../components/Spinner";

function Bookings() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [profiles, setProfiles] = useState<Record<number, ProfileDto>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const load = async () => {
      try {
        const list = await apiGetMyBookings();
        setBookings(list);

        const partnerIds = Array.from(
          new Set(list.map((b) => (b.masterId === user.id ? b.clientId : b.masterId)))
        );

        const loaded: Record<number, ProfileDto> = {};
        await Promise.all(
          partnerIds.map(async (id) => {
            try {
              loaded[id] = await apiGetProfile(id);
            } catch {
              // ignore
            }
          })
        );
        setProfiles(loaded);
      } catch (err: any) {
        setError(err.message || "Не удалось загрузить сеансы");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, authLoading, navigate]);

  const handleComplete = async (bookingId: number) => {
    setBusyId(bookingId);
    setError("");
    try {
      const updated = await apiCompleteBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.bookingId === bookingId ? updated : b)));
    } catch (err: any) {
      setError(err.message || "Не удалось завершить запись");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (bookingId: number) => {
    if (!confirm("Отменить эту запись?")) return;
    setBusyId(bookingId);
    setError("");
    try {
      const updated = await apiCancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.bookingId === bookingId ? updated : b)));
    } catch (err: any) {
      setError(err.message || "Не удалось отменить запись");
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || loading) {
    return <LoadingScreen />;
  }

  if (!user) return null;

  const activeBookings = bookings.filter((b) => b.bookingStatus === 0);
  const historyBookings = bookings.filter((b) => b.bookingStatus !== 0);

  return (
    <div className="relative py-[70px] flex items-center justify-center px-6">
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
          onClick={() => navigate(-1)}
          className="text-[#9747FF] hover:text-white text-[36px] leading-none pt-6 transition-colors cursor-pointer"
          title="Назад"
        >
          &lt;
        </button>

        <div className="bg-[#121318] flex-1 rounded-2xl p-6 lg:p-8 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <h1 className="text-[28px] font-semibold text-white shrink-0">Мои сеансы</h1>
            <div className="flex-1 border-t border-[#555]/60" />
          </div>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}

          {/* Актуальные */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[20px] text-[#9747FF]">Актуальные</h2>

            {activeBookings.length === 0 ? (
              <div className="text-sm text-[#777] py-4">Актуальных записей пока нет</div>
            ) : (
              activeBookings.map((b) => {
                const isMaster = b.masterId === user.id;
                const partnerId = isMaster ? b.clientId : b.masterId;
                const partnerName = profiles[partnerId]?.user.name ?? `user_${partnerId}`;
                const formattedAt = new Date(b.bookingDate).toLocaleString("ru-RU", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div key={b.bookingId} className="flex flex-col gap-2">
                    <div className="flex items-stretch gap-2">
                      <div className="flex-1 bg-[#553D79] rounded-2xl px-6 py-5 flex flex-col gap-2 text-white">
                        <div className="flex gap-4 text-[18px]">
                          <span className="font-semibold w-[110px] shrink-0">Время:</span>
                          <span className="opacity-90">{formattedAt}</span>
                        </div>
                        <div className="flex gap-4 text-[18px]">
                          <span className="font-semibold w-[110px] shrink-0">Детали:</span>
                          <span className="opacity-90">{b.bookingDescription}</span>
                        </div>
                        <div className="flex gap-4 text-[15px] pt-1 opacity-75">
                          <button
                            type="button"
                            onClick={() => navigate(`/chats/${b.chatId}`)}
                            className="underline hover:text-white cursor-pointer"
                          >
                            Открыть чат
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${partnerId}`)}
                        className="text-sm text-white/80 hover:text-[#9747FF] transition-colors cursor-pointer px-1 flex items-center justify-center"
                        style={{ writingMode: "vertical-rl" }}
                        title={`Открыть профиль @${partnerName}`}
                      >
                        @{partnerName}
                      </button>
                    </div>

                    <div className="flex justify-end gap-2 pr-7">
                      <button
                        type="button"
                        disabled={busyId === b.bookingId}
                        onClick={() => handleCancel(b.bookingId)}
                        className="w-9 h-9 rounded-full border border-red-400 text-red-400 hover:bg-red-500/20 flex items-center justify-center text-sm transition-colors disabled:opacity-50 cursor-pointer"
                        title="Отменить запись"
                      >
                        ✕
                      </button>
                      {isMaster && (
                        <button
                          type="button"
                          disabled={busyId === b.bookingId}
                          onClick={() => handleComplete(b.bookingId)}
                          className="w-9 h-9 rounded-full bg-[#553D79] hover:bg-[#9747FF] text-white flex items-center justify-center text-sm transition-colors disabled:opacity-50 cursor-pointer"
                          title="Завершить запись"
                        >
                          {busyId === b.bookingId ? <Spinner size={14} /> : "✓"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* История */}
          {historyBookings.length > 0 && (
            <div className="flex flex-col gap-3 pt-2 border-t border-[#2A2D36]">
              <h2 className="text-[20px] text-[#888]">История</h2>
              {historyBookings.map((b) => {
                const isMaster = b.masterId === user.id;
                const partnerId = isMaster ? b.clientId : b.masterId;
                const partnerName = profiles[partnerId]?.user.name ?? `user_${partnerId}`;
                const formattedAt = new Date(b.bookingDate).toLocaleString("ru-RU", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });
                const isCompleted = b.bookingStatus === 1;

                return (
                  <div
                    key={b.bookingId}
                    className="bg-[#1B1D24] border border-[#2A2D36] rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-white text-[17px] font-semibold">{formattedAt}</span>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full ${
                            isCompleted
                              ? "bg-green-500/20 text-green-300"
                              : "bg-red-500/20 text-red-300"
                          }`}
                        >
                          {isCompleted ? "Завершён" : "Отменён"}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/profile/${partnerId}`)}
                          className="text-sm text-[#9747FF] hover:underline cursor-pointer"
                        >
                          @{partnerName}
                        </button>
                      </div>
                      <p className="text-sm text-[#aaa] mt-1 truncate">{b.bookingDescription}</p>
                    </div>

                    {!isMaster && isCompleted && (
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${b.masterId}?bookingId=${b.bookingId}`)}
                        className="text-sm text-[#9747FF] hover:text-white border border-[#9747FF] rounded-xl px-3 py-1.5 shrink-0 transition-colors cursor-pointer"
                      >
                        Оставить отзыв
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Bookings;
