import Noize1 from "../assets/var1.png";
import { useNavigate } from "react-router-dom";
import ImageGallery from "../components/Scroll";
import type { GalleryItem } from "../types/GalleryItem";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { apiGetProfile, type ProfileDto } from "../api/api";
import { Avatar } from "../components/Avatar";
import { LoadingScreen } from "../components/Spinner";

function Cabinet() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/login"); return; }
    if (user.accountType === 0) { navigate("/Cabinet_user"); return; }

    apiGetProfile(user.id)
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false));
  }, [user, authLoading, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (authLoading || loadingProfile) {
    return <LoadingScreen />;
  }

  if (!user || !profile) return null;

  const galleryItems: GalleryItem[] = profile.images.map((img) => ({
    id: img.id,
    image: img.base64Data,
    title: "",
  }));

  return (
    <div className="relative flex items-center justify-center px-6 lg:px-10 pt-[80px] pb-16">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt="menu"
      />
      <div className="bg-[#121318] rounded-2xl flex flex-col w-full max-w-[1120px] gap-6 p-6 lg:p-8">
        <div className=" flex flex-row gap-5">
          <div className=" flex flex-col justify-center items-center gap-5">
       
            <Avatar src={profile.avatarBase64} size={173} isEditable={false} />
            <button
              className="Button_3"
              onClick={() => navigate("/cabinet_edit")}
            >
              редактировать
            </button>
          </div>
          <div className=" flex flex-col w-full gap-1">
            <div className="text-[32px]">{user.name}</div>
            <div>{user.email}</div>
            <div className="border h-0"></div>
            <div className=""> О себе:</div>
            <div className="">{profile.description || "—"}</div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 w-full items-start gap-6">
          <div className="lg:col-span-4 w-full">
            <div className="w-full bg-[#1B1D24] border border-[#2A2D36] rounded-2xl">
              <div className="h-[282px] w-full flex flex-col gap-3 rounded-2xl overflow-y-auto px-5 py-5 whitespace-pre-wrap text-white">
                {profile.contacts || "Контакты не указаны"}
              </div>
            </div>
          </div>
          <div className="lg:col-span-8 w-full min-w-0">
            <div className="flex flex-row gap-5 items-center mb-2">
              <div className="shrink-0">Моя галерея</div>
              <div className="grow border h-0" />
            </div>
            <div className="w-full min-w-0 overflow-hidden">
              <ImageGallery galleryItems={galleryItems} isEditable={false} />
            </div>
          </div>
        </div>

        <div className="flex w-full">
          <button
            className="Button_3 top-5 mt-5 py-1 text-sm z-10"
            onClick={handleLogout}
          >
            Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
}

export default Cabinet;
