import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Noize1 from "../assets/var1.png";
import Noize2 from "../assets/var2.png";
import { useAuth } from "../context/AuthContext";
import {
  apiCreateOrGetChat,
  apiGetMyChats,
  apiGetProfile,
  type ChatDto,
  type ProfileDto,
} from "../api/api";
import { Avatar } from "../components/Avatar";
import { LoadingScreen } from "../components/Spinner";

function Chats() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [chats, setChats] = useState<ChatDto[]>([]);
  const [profiles, setProfiles] = useState<Record<number, ProfileDto>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const masterIdParam = searchParams.get("masterId");
    const init = async () => {
      try {
        if (masterIdParam) {
          const masterId = Number(masterIdParam);
          if (masterId > 0 && masterId !== user.id) {
            const chat = await apiCreateOrGetChat(masterId);
            navigate(`/chats/${chat.id}`, { replace: true });
            return;
          }
        }

        const list = await apiGetMyChats();
        setChats(list);

        const partnerIds = Array.from(
          new Set(list.map((c) => (c.masterId === user.id ? c.clientId : c.masterId)))
        );

        const loaded: Record<number, ProfileDto> = {};
        await Promise.all(
          partnerIds.map(async (id) => {
            try {
              loaded[id] = await apiGetProfile(id);
            } catch {
              // ignore missing profile
            }
          })
        );
        setProfiles(loaded);
      } catch (err: any) {
        setError(err.message || "Не удалось загрузить чаты");
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [user, authLoading, navigate, searchParams]);

  if (authLoading || loading) {
    return <LoadingScreen />;
  }

  if (!user) return null;

  return (
    <div className="relative py-[100px] flex flex-col items-center px-4">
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

      <div className="bg-[#121318] w-full max-w-[760px] rounded-2xl p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-[32px] font-bold text-white">Чаты</h1>
          <span className="text-sm text-[#888]">{chats.length} диалогов</span>
        </div>

        <div className="border-t border-[#2A2D36]" />

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        {chats.length === 0 ? (
          <div className="py-12 text-center text-[#888] flex flex-col items-center gap-4">
            <p className="text-[18px]">У вас пока нет диалогов</p>
            <button
              className="Button_2 px-6 py-2"
              onClick={() => navigate("/masters")}
            >
              Найти мастера
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {chats.map((chat) => {
              const partnerId = chat.masterId === user.id ? chat.clientId : chat.masterId;
              const partner = profiles[partnerId];
              const partnerName = partner?.user.name ?? `Пользователь #${partnerId}`;
              const lastTime = chat.lastMessage
                ? new Date(chat.lastMessage.createdAt).toLocaleTimeString("ru-RU", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";

              return (
                <button
                  key={chat.id}
                  onClick={() => navigate(`/chats/${chat.id}`)}
                  className="w-full text-left bg-[#1B1D24] hover:bg-[#232630] border border-[#2A2D36] hover:border-[#9747FF] transition-colors rounded-2xl p-4 flex items-center gap-4 cursor-pointer"
                >
                  <Avatar src={partner?.avatarBase64} size={64} isEditable={false} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white text-[20px] font-semibold truncate">
                        @{partnerName}
                      </span>
                      {lastTime && (
                        <span className="text-xs text-[#777] flex-shrink-0">{lastTime}</span>
                      )}
                    </div>
                    <p className="text-sm text-[#999] truncate mt-1">
                      {chat.lastMessage ? chat.lastMessage.text : "Сообщений пока нет"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Chats;
