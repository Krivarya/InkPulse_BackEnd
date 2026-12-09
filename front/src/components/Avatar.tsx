// Компонент аватара.
// В режиме isEditable=true — при клике открывает выбор файла и сразу загружает на сервер.

import { useRef, useState } from "react";
import { apiUpdateAvatar, compressImage } from "../api/api";
import { Spinner } from "./Spinner";

interface AvatarProps {
  src: string | null | undefined;
  size?: number;
  isEditable?: boolean;
  onUpdated?: (newBase64: string) => void;
}

export function Avatar({ src, size = 173, isEditable = false, onUpdated }: AvatarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const displayed = preview ?? src;

  const handleClick = () => {
    if (isEditable && !uploading) fileInputRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { base64, mimeType } = await compressImage(file, 512, 0.85);
      await apiUpdateAvatar(base64, mimeType);
      setPreview(base64);
      onUpdated?.(base64);
    } catch (err: any) {
      alert("Ошибка загрузки аватара: " + (err.message || "неизвестная ошибка"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      className="relative border rounded-[100%] flex-shrink-0 overflow-hidden border"
      style={{ width: size, height: size }}
      onClick={handleClick}
    >
      {displayed ? (
        <img
          src={displayed}
          alt="avatar"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center opacity-40 text-sm">
          avatar
        </div>
      )}

      {isEditable && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition-opacity cursor-pointer">
          {uploading ? (
            <Spinner size={28} />
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
