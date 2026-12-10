// ─────────────────────────────────────────────────────────────────────────────
// Центральный API-модуль для InkPulse
// ─────────────────────────────────────────────────────────────────────────────

import {
  mockAddImage,
  mockCreateReview,
  mockDeleteImage,
  mockDeleteReview,
  mockGetAllUsers,
  mockGetDesigners,
  mockGetMasters,
  mockGetMe,
  mockGetProfile,
  mockGetRating,
  mockGetRatingsBatch,
  mockGetReviews,
  mockGetUserById,
  mockLogin,
  mockRefresh,
  mockRegister,
  mockUpdateAvatar,
  mockUpdateMyProfile,
  mockUpdateReview,
} from "./mock";

export const BASE_URL = "http://127.0.0.1:8080";

export type ApiMode = "real" | "mock";

// export const API_MODE: ApiMode =
// import.meta.env.VITE_API_MODE === "real" ? "real" : "mock";
export const API_MODE = true ? "real" : "mock";

// ── Типы ─────────────────────────────────────────────────────────────────────

export type AccountType = 0 | 1 | 2; // 0=User, 1=TattooMaster, 2=Designer

export interface UserDto {
  id: number;
  name: string;
  email: string;
  accountType: AccountType;
  createdAt: string;
}

export interface ImageDto {
  id: number;
  base64Data: string;
  mimeType: string | null;
  createdAt: string;
}

export interface ProfileDto {
  id: number;
  userId: number;
  description: string;
  contacts: string;
  avatarBase64: string | null;
  avatarMimeType: string | null;
  updatedAt: string;
  user: UserDto;
  images: ImageDto[];
}

export interface ReviewDto {
  id: number;
  bookingId?: number;
  authorId: number;
  authorName: string;
  targetUserId: number;
  rating: number;
  text: string;
  createdAt: string;
}

export interface UserRatingDto {
  userId: number;
  averageRating: number;
  reviewCount: number;
}

export interface MessageDto {
  id: number;
  chatId: number;
  senderId: number | null;
  type: number; // 0 = Text, 1 = ReviewAvailable
  text: string;
  bookingId: number | null;
  createdAt: string;
}

export interface ChatDto {
  id: number;
  masterId: number;
  clientId: number;
  lastMessage: MessageDto | null;
  createdAt: string;
}

export interface BookingDto {
  bookingId: number;
  masterId: number;
  clientId: number;
  chatId: number;
  bookingStatus: number; // 0 = Scheduled, 1 = Completed, 2 = Canceled
  bookingDate: string;
  bookingDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
}

interface BackendPagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

interface BackendMasterCard {
  id: number;
  name: string;
  accountType: AccountType;
  avatarUrl: string | null;
}

interface BackendPortfolioWork {
  id: number;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
}

interface BackendMasterProfile {
  id: number;
  name: string;
  accountType: AccountType;
  avatarUrl: string | null;
  description: string;
  contacts: string;
  updatedAt: string;
  portfolio: BackendPortfolioWork[];
}

interface BackendReview {
  id: number;
  bookingId: number;
  masterId: number;
  authorId: number;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

interface BackendMasterRating {
  masterId: number;
  averageRating: number;
  reviewsCount: number;
}

// ── Хранилище токенов ─────────────────────────────────────────────────────────

export const TokenStore = {
  getAccess: () => sessionStorage.getItem("accessToken"),
  getRefresh: () => null as string | null,
  set: (access: string, _refresh?: string) => {
    sessionStorage.setItem("accessToken", access);
  },
  clear: () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("currentUser");
  },
  getUser: (): UserDto | null => {
    const raw = sessionStorage.getItem("currentUser");
    return raw ? JSON.parse(raw) : null;
  },
  setUser: (user: UserDto) => {
    sessionStorage.setItem("currentUser", JSON.stringify(user));
  },
};

// ── Базовый fetch с авторизацией ──────────────────────────────────────────────

let refreshInFlight: Promise<AuthResponse> | null = null;

async function refreshSession(): Promise<AuthResponse> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Refresh failed");
        const data: AuthResponse = await res.json();
        TokenStore.set(data.accessToken);
        TokenStore.setUser(data.user);
        return data;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false,
  retryOn401 = true
): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  };

  if (withAuth) {
    const token = TokenStore.getAccess();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && withAuth && retryOn401 && path !== "/auth/refresh") {
    try {
      await refreshSession();
      return request<T>(path, options, withAuth, false);
    } catch {
      TokenStore.clear();
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;

  return res.json();
}

function dataUrlToBlob(dataUrl: string, mimeType: string): Blob {
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function apiRegister(
  name: string,
  email: string,
  password: string,
  accountType: AccountType
): Promise<AuthResponse> {
  if (API_MODE === "mock") return mockRegister(name, email, password, accountType);
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, accountType }),
  });
}

export async function apiLogin(
  email: string,
  password: string
): Promise<AuthResponse> {
  if (API_MODE === "mock") return mockLogin(email, password);
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function apiRefresh(refreshToken = ""): Promise<AuthResponse> {
  if (API_MODE === "mock") return mockRefresh(refreshToken);
  return refreshSession();
}

export async function apiLogout(): Promise<void> {
  if (API_MODE === "mock") return;
  await request("/auth/logout", { method: "POST" });
}

export async function apiGetMe(): Promise<UserDto> {
  if (API_MODE === "mock") return mockGetMe();
  return request("/auth/me", {}, true);
}

// ── Users / Masters / Designers ───────────────────────────────────────────────

function mapCardToUser(card: BackendMasterCard): UserDto {
  return {
    id: card.id,
    name: card.name,
    email: "",
    accountType: card.accountType,
    createdAt: "",
  };
}

export async function apiGetAllUsers(): Promise<UserDto[]> {
  if (API_MODE === "mock") return mockGetAllUsers();
  const res = await request<BackendPagedResponse<BackendMasterCard>>(
    "/profiles/masters?page=1&pageSize=50"
  );
  return res.items.map(mapCardToUser);
}

export async function apiGetMasters(): Promise<UserDto[]> {
  if (API_MODE === "mock") return mockGetMasters();
  const res = await request<BackendPagedResponse<BackendMasterCard>>(
    "/profiles/masters?accountType=1&page=1&pageSize=50"
  );
  return res.items.map(mapCardToUser);
}

export async function apiGetDesigners(): Promise<UserDto[]> {
  if (API_MODE === "mock") return mockGetDesigners();
  const res = await request<BackendPagedResponse<BackendMasterCard>>(
    "/profiles/masters?accountType=2&page=1&pageSize=50"
  );
  return res.items.map(mapCardToUser);
}

export async function apiGetUserById(id: number): Promise<UserDto> {
  if (API_MODE === "mock") return mockGetUserById(id);
  const p = await request<BackendMasterProfile>(`/profiles/${id}`);
  return {
    id: p.id,
    name: p.name,
    email: "",
    accountType: p.accountType,
    createdAt: p.updatedAt,
  };
}

// ── Profiles ──────────────────────────────────────────────────────────────────

export async function apiGetProfile(userId: number): Promise<ProfileDto> {
  if (API_MODE === "mock") return mockGetProfile(userId);
  const p = await request<BackendMasterProfile>(`/profiles/${userId}`);
  return {
    id: p.id,
    userId: p.id,
    description: p.description,
    contacts: p.contacts,
    avatarBase64: p.avatarUrl,
    avatarMimeType: null,
    updatedAt: p.updatedAt,
    user: {
      id: p.id,
      name: p.name,
      email: "",
      accountType: p.accountType,
      createdAt: p.updatedAt,
    },
    images: p.portfolio.map((w) => ({
      id: w.id,
      base64Data: w.imageUrl,
      mimeType: null,
      createdAt: w.createdAt,
    })),
  };
}

export async function apiUpdateMyProfile(
  description?: string,
  contacts?: string,
  name?: string
): Promise<void> {
  if (API_MODE === "mock") return mockUpdateMyProfile(description ?? "", contacts ?? "");
  await request("/profiles/me", {
    method: "PUT",
    body: JSON.stringify({
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(contacts !== undefined ? { contacts } : {}),
    }),
  }, true);
}

export async function apiUpdateAvatar(
  base64Data: string,
  mimeType: string
): Promise<void> {
  if (API_MODE === "mock") return mockUpdateAvatar(base64Data, mimeType);
  const form = new FormData();
  form.append("file", dataUrlToBlob(base64Data, mimeType), "avatar.jpg");
  await request("/profiles/me/avatar", {
    method: "PUT",
    body: form,
  }, true);
}

export async function apiAddImage(
  base64Data: string,
  mimeType: string
): Promise<ImageDto> {
  if (API_MODE === "mock") return mockAddImage(base64Data, mimeType);
  const form = new FormData();
  form.append("file", dataUrlToBlob(base64Data, mimeType), "work.jpg");
  const w = await request<BackendPortfolioWork>("/profiles/me/images", {
    method: "POST",
    body: form,
  }, true);
  return {
    id: w.id,
    base64Data: w.imageUrl,
    mimeType,
    createdAt: w.createdAt,
  };
}

export async function apiDeleteImage(imageId: number): Promise<void> {
  if (API_MODE === "mock") return mockDeleteImage(imageId);
  return request(`/profiles/me/images/${imageId}`, {
    method: "DELETE",
  }, true);
}

// ── Reviews ───────────────────────────────────────────────────────────────────

function mapReview(r: BackendReview): ReviewDto {
  return {
    id: r.id,
    bookingId: r.bookingId,
    authorId: r.authorId,
    authorName: `Пользователь #${r.authorId}`,
    targetUserId: r.masterId,
    rating: r.rating,
    text: r.comment,
    createdAt: r.createdAt,
  };
}

export async function apiGetReviews(userId: number): Promise<ReviewDto[]> {
  if (API_MODE === "mock") return mockGetReviews(userId);
  const items = await request<BackendReview[]>(`/reviews/master/${userId}`);
  return items.map(mapReview);
}

export async function apiCreateReview(
  targetUserId: number,
  rating: number,
  text: string,
  bookingId = 0
): Promise<ReviewDto> {
  if (API_MODE === "mock") return mockCreateReview(targetUserId, rating, text);
  const created = await request<BackendReview>("/reviews", {
    method: "POST",
    body: JSON.stringify({ bookingId, rating, comment: text }),
  }, true);
  return mapReview(created);
}

export async function apiGetRating(userId: number): Promise<UserRatingDto> {
  if (API_MODE === "mock") return mockGetRating(userId);
  const r = await request<BackendMasterRating>(`/reviews/master/${userId}/rating`);
  return {
    userId: r.masterId,
    averageRating: r.averageRating,
    reviewCount: r.reviewsCount,
  };
}

export async function apiGetRatingsBatch(userIds: number[]): Promise<UserRatingDto[]> {
  if (API_MODE === "mock") return mockGetRatingsBatch(userIds);
  return Promise.all(userIds.map((id) => apiGetRating(id)));
}

export async function apiUpdateReview(
  reviewId: number,
  rating: number,
  text: string
): Promise<ReviewDto> {
  if (API_MODE === "mock") return mockUpdateReview(reviewId, rating, text);
  const updated = await request<BackendReview>(`/reviews/${reviewId}`, {
    method: "PUT",
    body: JSON.stringify({ rating, comment: text }),
  }, true);
  return mapReview(updated);
}

export async function apiDeleteReview(reviewId: number): Promise<void> {
  if (API_MODE === "mock") return mockDeleteReview(reviewId);
  return request(`/reviews/${reviewId}`, { method: "DELETE" }, true);
}

// ── Chat & Booking ────────────────────────────────────────────────────────────

export async function apiGetMyChats(): Promise<ChatDto[]> {
  return request("/chat/my", {}, true);
}

export async function apiCreateOrGetChat(masterId: number): Promise<ChatDto> {
  return request("/chat", {
    method: "POST",
    body: JSON.stringify({ masterId }),
  }, true);
}

export async function apiGetChatMessages(chatId: number): Promise<MessageDto[]> {
  return request(`/chat/${chatId}/messages`, {}, true);
}

export async function apiSendChatMessage(chatId: number, text: string): Promise<MessageDto> {
  return request(`/chat/${chatId}/messages`, {
    method: "POST",
    body: JSON.stringify({ text }),
  }, true);
}

export async function apiCreateBooking(
  chatId: number,
  clientId: number,
  bookingDate: string,
  bookingDescription: string
): Promise<BookingDto> {
  return request("/booking", {
    method: "POST",
    body: JSON.stringify({ chatId, clientId, bookingDate, bookingDescription }),
  }, true);
}

export async function apiGetMasterBusySlots(masterId: number): Promise<{ at: string }[]> {
  return request(`/booking/master/${masterId}/busy`);
}

export async function apiGetMyBookings(): Promise<BookingDto[]> {
  return request("/booking/my", {}, true);
}

export async function apiCompleteBooking(bookingId: number): Promise<BookingDto> {
  return request(`/booking/${bookingId}/complete`, { method: "POST" }, true);
}

export async function apiCancelBooking(bookingId: number): Promise<BookingDto> {
  return request(`/booking/${bookingId}/cancel`, { method: "POST" }, true);
}

// ── Утилита: сжать картинку в base64 ─────────────────────────────────────────

export function compressImage(
  file: File,
  maxWidth = 1280,
  quality = 0.75
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      const mimeType = "image/jpeg";
      const base64 = canvas.toDataURL(mimeType, quality);
      resolve({ base64, mimeType });
    };
    img.onerror = reject;
    img.src = url;
  });
}
