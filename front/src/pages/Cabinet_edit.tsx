import Noize1 from "../assets/var1.png";
import { useNavigate } from "react-router-dom";
import ImageGallery from "../components/Scroll";
import type { GalleryItem } from "../types/GalleryItem";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import {
  apiGetProfile,
  apiUpdateMyProfile,
  apiAddImage,
  apiDeleteImage,
  compressImage,
  type ProfileDto,
} from "../api/api";
import { LoadingScreen, Spinner } from "../components/Spinner";
import { Avatar } from "../components/Avatar";

function Cabinet_edit() {
  const { user, refreshUser, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contacts, setContacts] = useState("");
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/login"); return; }

    setName(user.name);
    apiGetProfile(user.id)
      .then((p) => {
        setProfile(p);
        setName(p.user.name || user.name);
        setDescription(p.description);
        setContacts(p.contacts);
        setGalleryItems(
          p.images.map((img) => ({ id: img.id, image: img.base64Data, title: "" }))
        );
      })
      .finally(() => setLoadingProfile(false));
  }, [user?.id, authLoading, navigate]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setSaveError("Юзернейм должен быть не короче 2 символов");
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      await apiUpdateMyProfile(description, contacts, trimmedName);
      await refreshUser();
      navigate("/cabinet");
    } catch (err: any) {
      setSaveError(err.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleAddImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const { base64, mimeType } = await compressImage(file);
      const img = await apiAddImage(base64, mimeType);
      setGalleryItems((prev) => [...prev, { id: img.id, image: img.base64Data, title: "" }]);
    } catch (err: any) {
      alert("Ошибка загрузки: " + (err.message || "неизвестная ошибка"));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await apiDeleteImage(id);
      setGalleryItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert("Ошибка удаления: " + (err.message || "неизвестная ошибка"));
    }
  };

  if (authLoading || loadingProfile) {
    return <LoadingScreen />;
  }

  if (!user || !profile) return null;

  return (
    <div className="relative flex flex-col items-center justify-center px-6 lg:px-10 pt-[80px] pb-16">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt="menu"
      />
      <div className="bg-[#121318] rounded-2xl flex flex-col w-full max-w-[1120px] gap-6 p-6 lg:p-8">
        <div className=" flex flex-row gap-5">
          <div className=" flex flex-col justify-center items-center gap-5">
           
            <Avatar
              src={profile.avatarBase64}
              size={173}
              isEditable={true}
            />
            <div className="text-xs opacity-50 text-center w-[173px]">нажмите на фото для смены</div>
            <button
              className="Button_3 w-[275px] flex justify-center items-center gap-2 disabled:opacity-60"
              onClick={handleSave}
              disabled={saving}
            >
              {saving && <Spinner />}
              {saving ? "Сохранение..." : "сохранить"}
            </button>
            {saveError && <p className="text-red-500 text-xs text-center">{saveError}</p>}
          </div>
          <div className=" flex flex-col w-full gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaveError("");
              }}
              maxLength={100}
              placeholder="Юзернейм"
              className="bg-[#1B1D24] border border-[#2A2D36] focus:border-[#9747FF] focus:outline-none rounded-xl px-4 py-2 text-[24px] text-white"
            />
            <div className="text-[#888]">{user.email}</div>
            <div className="border h-0"></div>
            <div className="flex"> О себе:</div>
            <textarea
              className="border bg-[#1E1E24] text-white px-3 py-2 rounded-lg resize-none h-[80px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Расскажите о себе..."
            />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 w-full items-start gap-6">
          <div className="lg:col-span-4 w-full">
            <textarea
              className="w-full h-[282px] bg-[#1B1D24] border border-[#2A2D36] focus:border-[#9747FF] focus:outline-none rounded-2xl overflow-y-auto text-white placeholder:text-[#555] px-5 py-5 resize-none"
              value={contacts}
              onChange={(e) => setContacts(e.target.value)}
              placeholder="Контактная информация..."
            />
          </div>
          <div className="lg:col-span-8 w-full min-w-0">
            <div className="flex flex-row gap-5 items-center mb-2">
              <div className="flex flex-row gap-3 items-center shrink-0">
                Моя галерея
                <button
                  className="EditButton flex justify-self-center items-center gap-1 px-3 py-1 text-sm disabled:opacity-60"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? <Spinner size={14} /> : "+ фото"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAddImage}
                />
              </div>
              <div className="grow border h-0" />
            </div>
            <div className="w-full min-w-0 overflow-hidden">
              <ImageGallery
                galleryItems={galleryItems}
                isEditable={true}
                onDeleteItem={handleDeleteItem}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cabinet_edit;
