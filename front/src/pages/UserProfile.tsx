import Noize1 from "../assets/var1.png";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import ImageGallery from "../components/Scroll";
import type { GalleryItem } from "../types/GalleryItem";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  apiGetProfile,
  apiGetReviews,
  apiGetUserById,
  apiCreateReview,
  apiUpdateReview,
  apiDeleteReview,
  apiGetMasterBusySlots,
  apiGetMyBookings,
  apiCreateOrGetChat,
  apiSendChatMessage,
  type BookingDto,
  type ProfileDto,
  type ReviewDto,
  type UserDto,
} from "../api/api";
import { Avatar } from "../components/Avatar";
import { MasterCalendar } from "../components/MasterCalendar";
import { LoadingScreen, Spinner } from "../components/Spinner";

function StarRating({
  value,
  onChange,
  readonly = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`text-2xl transition-colors leading-none ${readonly ? "cursor-default" : "cursor-pointer hover:scale-110"} ${star <= (hovered || value) ? "text-[#9747FF]" : "text-[#444]"
            }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ReviewCard({
  review,
  isOwn,
  onUpdated,
  onDeleted,
}: {
  review: ReviewDto;
  isOwn: boolean;
  onUpdated: (r: ReviewDto) => void;
  onDeleted: (id: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editRating, setEditRating] = useState(review.rating);
  const [editText, setEditText] = useState(review.text);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [author, setAuthor] = useState<UserDto | null>(null);

  useEffect(() => {
    apiGetUserById(review.authorId).then(setAuthor).catch(() => { });
  }, [review.authorId]);

  const accountRoleLabel =
    author?.accountType === 1
      ? "мастер"
      : author?.accountType === 2
        ? "дизайнер"
        : "клиент";

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await apiUpdateReview(review.id, editRating, editText);
      onUpdated(updated);
      setEditing(false);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Удалить отзыв?")) return;
    setDeleting(true);
    try {
      await apiDeleteReview(review.id);
      onDeleted(review.id);
    } catch (e: any) {
      alert(e.message);
      setDeleting(false);
    }
  };

  const date = new Date(review.createdAt).toLocaleDateString("ru-RU", {
    day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div className="bg-[#1B1D24] rounded-2xl px-6 py-5 flex flex-col gap-3 border border-[#2A2D36]">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="text-white font-semibold">{author?.name ?? review.authorName}</div>
          <div className="border-2 border-[#9747FF] text-[#9747FF] rounded-2xl px-2 text-xl">
            {accountRoleLabel}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {editing
            ? <StarRating value={editRating} onChange={setEditRating} />
            : <StarRating value={review.rating} readonly />
          }
          {isOwn && !editing && (
            <div className="flex gap-2 ml-2">
              <button
                onClick={() => { setEditRating(review.rating); setEditText(review.text); setEditing(true); }}
                className="text-[19px] text-[#9747FF] hover:text-white transition-colors px-2 py-1 border border-[#9747FF] rounded-lg"
              >
                изменить
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="text-[19px] text-red-400 hover:text-white transition-colors px-2 py-1 border border-red-400 rounded-lg disabled:opacity-50 flex items-center gap-1"
              >
                {deleting && <Spinner size={12} />}
                удалить
              </button>
            </div>
          )}
        </div>
      </div>

      {editing ? (
        <div className="flex flex-col gap-3">
          <textarea
            className="bg-[#121318] border border-[#2A2D36] rounded-lg px-4 py-2 text-white resize-none h-[80px] focus:outline-none focus:border-[#9747FF] transition-colors"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
          />
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => setEditing(false)}
              className="text-[19px] px-4 py-2 border border-[#2A2D36] rounded-lg hover:border-white transition-colors"
            >
              отмена
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !editText.trim()}
              className="text-[19px] px-4 py-2 bg-[#553D79] rounded-lg text-black hover:text-white transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Spinner size={14} />}
              сохранить
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-4">
          <p className="text-[#ccc] text-[19px] leading-relaxed">{review.text}</p>
          <div className="text-[19px] text-[#555] shrink-0">{date}</div>
        </div>
      )}
    </div>
  );
}

function ReviewForm({
  targetUserId,
  bookingId,
  onCreated,
}: {
  targetUserId: number;
  bookingId: number;
  onCreated: (r: ReviewDto) => void;
}) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) { setError("Напишите что-нибудь"); return; }
    setSubmitting(true);
    setError("");
    try {
      const r = await apiCreateReview(targetUserId, rating, text, bookingId);
      onCreated(r);
      setText("");
      setRating(5);
    } catch (e: any) {
      setError(e.message || "Ошибка");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-[#1B1D24] rounded-2xl px-6 py-5 border border-[#2A2D36] flex flex-col gap-4">
      <div className="text-white font-semibold">Оставить отзыв</div>
      <div className="flex items-center gap-3 text-[19px]">
        <span className="text-[19px] text-[#999]">Оценка:</span>
        <StarRating value={rating} onChange={setRating} />
      </div>
      <textarea
        className="bg-[#121318] border border-[#2A2D36] rounded-lg px-4 py-3 text-white resize-none h-[100px] focus:outline-none focus:border-[#9747FF] transition-colors placeholder:text-[#444] "
        placeholder="Поделитесь впечатлениями..."
        value={text}
        onChange={(e) => { setText(e.target.value); setError(""); }}
      />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className="w-[200px] bg-[#553D79] text-black py-3 rounded-4xl font-semibold hover:text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-[19px]"
        >
          {submitting && <Spinner />}
          Отправить
        </button>
      </div>
    </form>
  );
}

// ── Главная страница ──────────────────────────────────────────────────────────

function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const userId = Number(id) || 1;
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [busySlots, setBusySlots] = useState<{ at: string }[]>([]);
  const [myBookings, setMyBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);

  const currentUserId = currentUser?.id;
  const isOwner = currentUserId === userId;

  useEffect(() => {
    Promise.all([
      apiGetProfile(userId),
      apiGetReviews(userId),
      apiGetMasterBusySlots(userId).catch(() => []),
      currentUserId && !isOwner ? apiGetMyBookings().catch(() => []) : Promise.resolve([]),
    ])
      .then(([p, r, b, mb]) => {
        setProfile(p);
        setReviews(r);
        setBusySlots(b);
        setMyBookings(mb);
      })
      .catch(() => navigate("/error"))
      .finally(() => setLoading(false));
  }, [userId, currentUserId, isOwner, navigate]);

  const handleBookDate = async (date: Date) => {
    if (!currentUser) {
      navigate("/login");
      return;
    }
    try {
      const chat = await apiCreateOrGetChat(userId);
      const dateStr = date.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      await apiSendChatMessage(chat.id, `Здравствуйте! Хочу записаться к вам на ${dateStr}.`);
      navigate(`/chats/${chat.id}`);
    } catch (err: any) {
      alert(err.message || "Не удалось открыть чат для записи");
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (!profile) return null;

  const isMaster = profile.user.accountType !== 0;

  const galleryItems: GalleryItem[] = profile.images.map((img) => ({
    id: img.id, image: img.base64Data, title: "",
  }));

  const avgRating = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : null;

  const myReview = currentUser ? reviews.find((r) => r.authorId === currentUser.id) : undefined;
  const completedForMaster = currentUser
    ? myBookings.filter(
      (b) =>
        b.masterId === userId &&
        b.clientId === currentUser.id &&
        b.bookingStatus === 1 &&
        !reviews.some((r) => r.bookingId === b.bookingId)
    )
    : [];
  const requestedBookingId = Number(searchParams.get("bookingId"));
  const eligibleBooking =
    completedForMaster.find((b) => b.bookingId === requestedBookingId) ?? completedForMaster[0];
  const canLeaveReview = Boolean(currentUser && !isOwner && eligibleBooking);

  return (
    <div className="relative flex items-center justify-center px-6 lg:px-10 pt-[80px] pb-20">
      <img
        className="absolute -top-40 -right-80 -z-1 scale-50 pointer-events-none"
        src={Noize1}
        alt="menu"
      />
      <div className="flex flex-col max-w-[1120px] w-full gap-8">

        {/* Кнопка назад */}
        <button
          className="HeaderButton self-start flex items-center gap-2 text-[19px] opacity-70 hover:opacity-100 transition-opacity"
          onClick={() => navigate(-1)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="2em" viewBox="0 0 12 24">
            <path d="M0 0h12v24H0z" fill="none" />
            <path fill="currentColor" fillRule="evenodd" d="m3.343 12l7.071 7.071L9 20.485l-7.778-7.778a1 1 0 0 1 0-1.414L9 3.515l1.414 1.414z" />
          </svg>
          назад
        </button>

        {/* Шапка профиля */}
        <div className="bg-[#121318] flex flex-col gap-5 py-5 px-5">
          <div className="flex flex-row gap-5">
            <div className="flex flex-col justify-center items-center gap-5">
              <Avatar src={profile.avatarBase64} size={173} isEditable={isOwner} />
              {isOwner && (
                <button
                  className="Button_3"
                  onClick={() => navigate(isMaster ? "/cabinet_edit" : "/Cabinet_user")}
                >
                  редактировать
                </button>
              )}
            </div>
            <div className="flex flex-col w-full gap-1">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="text-[32px]">{profile.user.name}</div>
                {avgRating !== null && (
                  <div className="flex items-center gap-1">
                    <span className="text-[#9747FF] text-2xl">★</span>
                    <span className="text-xl font-semibold text-[#9747FF]">{avgRating}</span>
                    <span className="text-sm text-[#555] ml-1">({reviews.length})</span>
                  </div>
                )}
              </div>
              <div className="text-[#777]">{profile.user.email}</div>
              <div className="border h-0 mt-1"></div>
              <div className="mt-1 text-[#888]">О себе:</div>
              <div className="text-white">{profile.description || "—"}</div>
            </div>
          </div>

          {/* Контакты + галерея (только для мастеров и дизайнеров) */}
          {isMaster && (
            <div className="flex flex-col relative w-full gap-6">
              <div className="w-full min-w-0">
                <div className="flex flex-row items-center gap-4 mb-2">
                  <div className="shrink-0">Галерея работ</div>
                  <div className="grow border h-0" />
                </div>
                <div className="w-full min-w-0 overflow-hidden">
                  <ImageGallery galleryItems={galleryItems} isEditable={false} />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
                <div className="w-full bg-[#1B1D24] border border-[#2A2D36] rounded-2xl">
                  <div className="h-[282px] w-full flex flex-col gap-3 rounded-2xl overflow-y-auto px-5 py-5 whitespace-pre-wrap">
                    {profile.contacts || "Контакты не указаны"}
                  </div>
                </div>

                <div className="w-full">
                  <MasterCalendar
                    busySlots={busySlots}
                    isOwner={isOwner}
                    onBookDate={handleBookDate}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Секция отзывов (только для мастеров и дизайнеров) */}
        {isMaster && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-5 flex-wrap">
            <div className="text-[28px]">Отзывы</div>
            {avgRating !== null ? (
              <div className="flex items-center gap-2">
                <StarRating value={Math.round(avgRating)} readonly />
                <span className="text-[#9747FF] font-semibold">{avgRating}</span>
                <span className="text-[#555] text-sm">/ {reviews.length} {reviews.length === 1 ? "отзыв" : reviews.length < 5 ? "отзыва" : "отзывов"}</span>
              </div>
            ) : (
              <span className="text-[#555] text-sm">пока нет оценок</span>
            )}
            <div className="grow border h-0"></div>
          </div>

          {canLeaveReview && eligibleBooking && (
            <ReviewForm
              targetUserId={userId}
              bookingId={eligibleBooking.bookingId}
              onCreated={(r) => setReviews((prev) => [r, ...prev])}
            />
          )}

          {!currentUser && (
            <div className="text-[#555] text-sm text-center py-4">
              <a href="/login" className="text-[#9747FF] hover:underline">Войдите</a>, чтобы оставить отзыв
            </div>
          )}
          {isOwner && (
            <div className="text-[#555] text-[19px] text-center py-2">Это ваш профиль</div>
          )}
          {!isOwner && currentUser && !eligibleBooking && !myReview && (
            <div className="text-[#555] text-[19px] text-center py-2">
              Оставить отзыв можно только после завершения сеанса у этого мастера.
            </div>
          )}
          {!isOwner && currentUser && myReview && !eligibleBooking && (
            <div className="text-[#555] text-[19px] text-center py-2">Вы уже оставили отзыв. Найдите его ниже, чтобы изменить.</div>
          )}

          {reviews.length === 0 ? (
            <div className="text-[#555] text-center py-8 ">Отзывов пока нет</div>
          ) : (
            <div className="flex flex-col gap-4">
              {reviews.map((r) => (
                <ReviewCard
                  key={r.id}
                  review={r}
                  isOwn={currentUser?.id === r.authorId}
                  onUpdated={(updated) => setReviews((prev) => prev.map((x) => x.id === updated.id ? updated : x))}
                  onDeleted={(id) => setReviews((prev) => prev.filter((x) => x.id !== id))}
                />
              ))}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

export default UserProfile;
