import Noize1 from "../assets/var1.png";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  apiGetMasters,
  apiGetProfile,
  apiGetRatingsBatch,
  type UserDto,
  type ProfileDto,
  type UserRatingDto,
} from "../api/api";
import { LoadingScreen } from "../components/Spinner";

function StarDisplay({ value }: { value: number }) {
  return (
    <span className="text-[#9747FF]">
      {"★".repeat(Math.round(value))}{"☆".repeat(5 - Math.round(value))}
    </span>
  );
}

function MasterCard({
  user,
  rating,
  navigate,
}: {
  user: UserDto;
  rating: UserRatingDto | undefined;
  navigate: (p: string) => void;
}) {
  const [profile, setProfile] = useState<ProfileDto | null>(null);

  useEffect(() => {
    apiGetProfile(user.id).then(setProfile).catch(() => {});
  }, [user.id]);

  const img1 = profile?.images[0]?.base64Data;
  const img2 = profile?.images[1]?.base64Data;
  const imgMain = profile?.images[2]?.base64Data;

  return (
    <div className="w-full max-w-[1280px] bg-[#121318] rounded-2xl p-5 grid grid-cols-12 gap-5 items-stretch">
      <div className="col-span-4 lg:col-span-3 flex flex-col items-center justify-between gap-4">
        <div className="border rounded-full h-[140px] w-[140px] xl:h-[170px] xl:w-[170px] overflow-hidden flex items-center justify-center shrink-0">
          {profile?.avatarBase64 ? (
            <img src={profile.avatarBase64} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="opacity-40 text-sm">avatar</span>
          )}
        </div>
        <div className="text-[24px] xl:text-[30px] text-center truncate w-full">@{user.name}</div>
        <div className="w-full h-[165px] rounded-xl overflow-hidden bg-[#1B1D24] shrink-0">
          {img1 ? (
            <img src={img1} alt="работа" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-30 text-sm">нет фото</div>
          )}
        </div>
      </div>

      <div className="col-span-4 flex flex-col justify-between gap-4 min-w-0">
        <div className="py-2 tracking-[1px] w-full flex-1">
          {rating && rating.reviewCount > 0 ? (
            <p className="flex items-center gap-2 mb-2">
              <StarDisplay value={rating.averageRating} />
              <span className="text-[#9747FF] font-semibold">{Math.round(rating.averageRating * 10) / 10}</span>
              <span className="text-[#555] text-sm">({rating.reviewCount})</span>
            </p>
          ) : (
            <p className="text-[#555] text-[18px] mb-2">нет оценок</p>
          )}
          <p className="text-[17px] opacity-60 whitespace-pre-line line-clamp-4">
            {profile?.contacts || ""}
          </p>
        </div>

        <button className="Button_2 w-full cursor-pointer" onClick={() => navigate(`/profile/${user.id}`)}>
          Подробнее
        </button>

        <div className="w-full h-[165px] rounded-xl overflow-hidden bg-[#1B1D24] shrink-0">
          {img2 ? (
            <img src={img2} alt="работа" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-30 text-sm">нет фото</div>
          )}
        </div>
      </div>

      <div className="col-span-4 lg:col-span-5 rounded-xl overflow-hidden bg-[#1B1D24] h-[380px] lg:h-[420px]">
        {imgMain ? (
          <img src={imgMain} alt="работа" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-30 text-sm">нет фото</div>
        )}
      </div>
    </div>
  );
}

function Masters() {
  const navigate = useNavigate();
  const [masters, setMasters] = useState<UserDto[]>([]);
  const [ratings, setRatings] = useState<UserRatingDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const MASTERS_PER_PAGE = 3;

  useEffect(() => {
    apiGetMasters()
      .then(async (users) => {
        setMasters(users);
        if (users.length > 0) {
          const r = await apiGetRatingsBatch(users.map((u) => u.id)).catch(() => []);
          setRatings(r);
        }
      })
      .catch(() => setMasters([]))
      .finally(() => setLoading(false));
  }, []);

  const getRating = (id: number) => ratings.find((r) => r.userId === id);

  const indexOfLastMaster = currentPage * MASTERS_PER_PAGE;
  const indexOfFirstMaster = indexOfLastMaster - MASTERS_PER_PAGE;
  const currentMasters = masters.slice(indexOfFirstMaster, indexOfLastMaster);
  const totalPages = Math.ceil(masters.length / MASTERS_PER_PAGE);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <div className="relative py-[80px] px-6 lg:px-10 flex flex-col gap-[50px] items-center pb-16 max-w-[1360px] mx-auto w-full">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt=""
      />

      {masters.length === 0 ? (
        <div className="text-[24px] opacity-50 py-20">Мастеров пока нет</div>
      ) : (
        <>
          <div className="w-full flex flex-col gap-[50px] items-center">
            {currentMasters.map((m) => (
              <MasterCard key={m.id} user={m} rating={getRating(m.id)} navigate={navigate} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-4">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-xl bg-[#1B1D24] border border-[#2A2D36] text-white disabled:opacity-30 hover:border-[#9747FF] transition-colors cursor-pointer"
              >
                ←
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
                    currentPage === page
                      ? "bg-[#9747FF] text-white font-semibold"
                      : "bg-[#1B1D24] border border-[#2A2D36] text-white hover:border-[#9747FF]"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 rounded-xl bg-[#1B1D24] border border-[#2A2D36] text-white disabled:opacity-30 hover:border-[#9747FF] transition-colors cursor-pointer"
              >
                →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Masters;
