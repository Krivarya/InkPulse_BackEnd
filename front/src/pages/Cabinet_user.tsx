import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Noize1 from "../assets/var1.png";
import { useAuth } from "../context/AuthContext";
import { apiGetProfile, apiUpdateMyProfile, type ProfileDto } from "../api/api";
import { Avatar } from "../components/Avatar";
import { LoadingScreen, Spinner } from "../components/Spinner";

function Cabinet_user() {
  const navigate = useNavigate();
  const { user, logout, refreshUser, isLoading } = useAuth();

  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contacts, setContacts] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.accountType !== 0) {
      navigate("/cabinet");
      return;
    }

    setName(user.name);
    apiGetProfile(user.id)
      .then((p) => {
        setProfile(p);
        setDescription(p.description);
        setContacts(p.contacts);
      })
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false));
  }, [user?.id, user?.accountType, isLoading, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Имя должно быть не короче 2 символов");
      return;
    }

    setSaving(true);
    setError("");
    setSavedNotice("");
    try {
      await apiUpdateMyProfile(description, contacts, trimmedName);
      await refreshUser();
      setProfile((prev) =>
        prev ? { ...prev, description: description.trim(), contacts: contacts.trim() } : prev
      );
      setEditing(false);
      setSavedNotice("Профиль сохранён");
    } catch (err: any) {
      setError(err.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setName(user?.name ?? "");
    setDescription(profile?.description ?? "");
    setContacts(profile?.contacts ?? "");
    setError("");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (isLoading || loadingProfile) {
    return <LoadingScreen />;
  }

  if (!user) return null;

  return (
    <div className="relative flex items-center justify-center px-6 lg:px-10 pt-[80px] pb-16">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt="menu"
      />
      <form
        onSubmit={handleSave}
        className="bg-[#121318] rounded-2xl flex flex-col w-full max-w-[1120px] gap-6 p-6 lg:p-8"
      >
        <div className="flex flex-row gap-6 items-start">
          <div className="flex flex-col justify-center items-center gap-3 shrink-0">
            <Avatar src={profile?.avatarBase64} size={173} isEditable={true} />
            <div className="text-xs opacity-50 text-center w-[173px]">
              нажмите на фото для смены
            </div>
            {!editing ? (
              <button
                type="button"
                className="Button_3 cursor-pointer"
                onClick={() => {
                  setSavedNotice("");
                  setEditing(true);
                }}
              >
                редактировать
              </button>
            ) : (
              <div className="flex flex-col gap-2 w-full">
                <button
                  type="submit"
                  disabled={saving}
                  className="Button_3 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Spinner size={14} />}
                  {saving ? "Сохранение..." : "сохранить"}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="border border-[#2A2D36] hover:border-white text-[#ccc] py-1.5 rounded-xl text-sm cursor-pointer"
                >
                  отмена
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col w-full gap-2">
            {editing ? (
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                maxLength={100}
                placeholder="Имя"
                className="bg-[#1B1D24] border border-[#2A2D36] focus:border-[#9747FF] focus:outline-none rounded-xl px-4 py-2 text-[24px] text-white"
              />
            ) : (
              <div className="text-[32px]">{user.name}</div>
            )}

            <div className="text-[#888]">{user.email}</div>
            <div className="border-t border-[#2A2D36] my-1" />

            <div className="text-[#888]">О себе:</div>
            {editing ? (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Расскажите о себе..."
                className="bg-[#1B1D24] border border-[#2A2D36] focus:border-[#9747FF] focus:outline-none rounded-xl px-4 py-3 text-white resize-none h-[100px]"
              />
            ) : (
              <div className="text-white whitespace-pre-wrap">
                {profile?.description || "—"}
              </div>
            )}

            {error && <p className="text-red-400 text-sm">{error}</p>}
            {savedNotice && <p className="text-green-400 text-sm">{savedNotice}</p>}
          </div>
        </div>

        <div className="w-full">
          <div className="text-[#888] mb-2">Контактная информация:</div>
          {editing ? (
            <textarea
              value={contacts}
              onChange={(e) => setContacts(e.target.value)}
              placeholder="Контактная информация..."
              className="w-full h-[180px] bg-[#1B1D24] border border-[#2A2D36] focus:border-[#9747FF] focus:outline-none rounded-2xl overflow-y-auto text-white placeholder:text-[#555] px-5 py-4 resize-none"
            />
          ) : (
            <div className="w-full bg-[#1B1D24] border border-[#2A2D36] rounded-2xl">
              <div className="h-[180px] w-full flex flex-col gap-3 rounded-2xl overflow-y-auto px-5 py-4 whitespace-pre-wrap text-white">
                {profile?.contacts || "Контакты не указаны"}
              </div>
            </div>
          )}
        </div>

        <div className="flex w-full">
          <button
            type="button"
            className="Button_3 py-1 text-sm z-10 cursor-pointer"
            onClick={handleLogout}
          >
            Выйти из аккаунта
          </button>
        </div>
      </form>
    </div>
  );
}

export default Cabinet_user;
