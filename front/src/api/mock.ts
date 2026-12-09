import HeroImg from "../assets/hero.png";
import KittyImg from "../assets/Kitty.png";
import {
  TokenStore,
  type AccountType,
  type AuthResponse,
  type ImageDto,
  type ProfileDto,
  type ReviewDto,
  type UserDto,
  type UserRatingDto,
} from "./api";

let nextId = 100;
const genId = () => ++nextId;

const nowIso = () => new Date().toISOString();

// ── Начальные моковые пользователи, профили и отзывы ─────────────────────────

const seedUsers: UserDto[] = [
  {
    id: 1,
    name: "Алексей Ворон",
    email: "master1@inkpulse.local",
    accountType: 1,
    createdAt: "2026-09-01T10:00:00.000Z",
  },
  {
    id: 2,
    name: "Мария Блэк",
    email: "master2@inkpulse.local",
    accountType: 1,
    createdAt: "2026-09-05T12:00:00.000Z",
  },
  {
    id: 3,
    name: "Данил Нео",
    email: "master3@inkpulse.local",
    accountType: 1,
    createdAt: "2026-09-10T15:30:00.000Z",
  },
  {
    id: 4,
    name: "Елена Арт",
    email: "designer1@inkpulse.local",
    accountType: 2,
    createdAt: "2026-09-12T09:15:00.000Z",
  },
  {
    id: 5,
    name: "Илья Скетч",
    email: "designer2@inkpulse.local",
    accountType: 2,
    createdAt: "2026-09-18T14:20:00.000Z",
  },
  {
    id: 6,
    name: "Гость Клиент",
    email: "user@inkpulse.local",
    accountType: 0,
    createdAt: "2026-10-01T11:00:00.000Z",
  },
];

const mockUsers = new Map<number, UserDto>(seedUsers.map((u) => [u.id, u]));

const mockProfiles = new Map<number, ProfileDto>([
  [
    1,
    {
      id: 1,
      userId: 1,
      description:
        "Тату-мастер в стиле блэкворк и графика. Работаю по индивидуальным эскизам, стерильно и с любовью к деталям.",
      contacts:
        "Telegram: @voron_ink\nInstagram: @voron.tattoo\nГород: Москва, м. Китай-город",
      avatarBase64: KittyImg,
      avatarMimeType: "image/png",
      updatedAt: nowIso(),
      user: seedUsers[0],
      images: [
        { id: 1, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
        { id: 2, base64Data: KittyImg, mimeType: "image/png", createdAt: nowIso() },
        { id: 3, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
      ],
    },
  ],
  [
    2,
    {
      id: 2,
      userId: 2,
      description: "Минимализм, тонкие линии, ботаника и авторские мини-тату.",
      contacts: "Telegram: @maria_black\nГород: Санкт-Петербург",
      avatarBase64: HeroImg,
      avatarMimeType: "image/png",
      updatedAt: nowIso(),
      user: seedUsers[1],
      images: [
        { id: 4, base64Data: KittyImg, mimeType: "image/png", createdAt: nowIso() },
        { id: 5, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
      ],
    },
  ],
  [
    3,
    {
      id: 3,
      userId: 3,
      description: "Неотрад и цветные работы. Помогу доработать идею до готового эскиза.",
      contacts: "Telegram: @neo_ink\nГород: Москва",
      avatarBase64: null,
      avatarMimeType: null,
      updatedAt: nowIso(),
      user: seedUsers[2],
      images: [
        { id: 6, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
      ],
    },
  ],
  [
    4,
    {
      id: 4,
      userId: 4,
      description: "Дизайнер эскизов: дарк-фэнтези, орнаментал, индивидуальные проекты под любую зону.",
      contacts: "Telegram: @elena_sketch\nBehance: elena_art",
      avatarBase64: KittyImg,
      avatarMimeType: "image/png",
      updatedAt: nowIso(),
      user: seedUsers[3],
      images: [
        { id: 7, base64Data: KittyImg, mimeType: "image/png", createdAt: nowIso() },
        { id: 8, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
      ],
    },
  ],
  [
    5,
    {
      id: 5,
      userId: 5,
      description: "Графический дизайнер, делаю леттеринг, сигилы и концепт-эскизы.",
      contacts: "Telegram: @ilya_sketch",
      avatarBase64: HeroImg,
      avatarMimeType: "image/png",
      updatedAt: nowIso(),
      user: seedUsers[4],
      images: [
        { id: 9, base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
      ],
    },
  ],
]);

const mockReviews = new Map<number, ReviewDto[]>([
  [
    1,
    [
      {
        id: 1,
        authorId: 6,
        authorName: "Гость Клиент",
        targetUserId: 1,
        rating: 5,
        text: "Отличный мастер! Сделали всё быстро, аккуратно и практически без боли. Зажило идеально.",
        createdAt: "2026-11-15T14:30:00.000Z",
      },
      {
        id: 2,
        authorId: 4,
        authorName: "Елена Арт",
        targetUserId: 1,
        rating: 4,
        text: "Очень крутой эскиз, внимательное отношение к деталям. Студия уютная и чистая.",
        createdAt: "2026-10-28T18:10:00.000Z",
      },
    ],
  ],
  [
    2,
    [
      {
        id: 3,
        authorId: 6,
        authorName: "Гость Клиент",
        targetUserId: 2,
        rating: 5,
        text: "Очень нежные и ровные линии, спасибо!",
        createdAt: "2026-11-20T16:00:00.000Z",
      },
    ],
  ],
  [
    4,
    [
      {
        id: 4,
        authorId: 1,
        authorName: "Алексей Ворон",
        targetUserId: 4,
        rating: 5,
        text: "Шикарные эскизы, клиентам очень заходят.",
        createdAt: "2026-11-05T11:45:00.000Z",
      },
    ],
  ],
]);

function getOrCreateUser(userId: number): UserDto {
  const existing = mockUsers.get(userId);
  if (existing) return existing;

  const user: UserDto = {
    id: userId,
    name: `Пользователь #${userId}`,
    email: `user${userId}@inkpulse.local`,
    accountType: 1,
    createdAt: nowIso(),
  };
  mockUsers.set(userId, user);
  return user;
}

function getOrCreateProfile(userId: number): ProfileDto {
  const existing = mockProfiles.get(userId);
  if (existing) return existing;

  const user = getOrCreateUser(userId);
  const profile: ProfileDto = {
    id: userId,
    userId,
    description: "Описание профиля пока не заполнено.",
    contacts: "Контакты не указаны",
    avatarBase64: null,
    avatarMimeType: null,
    updatedAt: nowIso(),
    user,
    images: [
      { id: genId(), base64Data: HeroImg, mimeType: "image/png", createdAt: nowIso() },
    ],
  };
  mockProfiles.set(userId, profile);
  return profile;
}

function getCurrentUserId(): number {
  return TokenStore.getUser()?.id ?? 1;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function mockRegister(
  name: string,
  email: string,
  _password: string,
  accountType: AccountType
): Promise<AuthResponse> {
  const exists = Array.from(mockUsers.values()).some(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
  if (exists) {
    throw new Error("Пользователь с таким email уже существует");
  }

  const id = genId();
  const user: UserDto = {
    id,
    name,
    email,
    accountType,
    createdAt: nowIso(),
  };
  mockUsers.set(id, user);
  getOrCreateProfile(id);

  return {
    accessToken: `mock-access-${id}`,
    refreshToken: `mock-refresh-${id}`,
    user: structuredClone(user),
  };
}

export async function mockLogin(
  email: string,
  _password: string
): Promise<AuthResponse> {
  let user = Array.from(mockUsers.values()).find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (!user) {
    const id = genId();
    user = {
      id,
      name: email.split("@")[0] || `User #${id}`,
      email,
      accountType: 1,
      createdAt: nowIso(),
    };
    mockUsers.set(id, user);
    getOrCreateProfile(id);
  }

  return {
    accessToken: `mock-access-${user.id}`,
    refreshToken: `mock-refresh-${user.id}`,
    user: structuredClone(user),
  };
}

export async function mockRefresh(refreshToken: string): Promise<AuthResponse> {
  const user = TokenStore.getUser() ?? seedUsers[0];
  return {
    accessToken: `mock-access-${user.id}`,
    refreshToken: refreshToken || `mock-refresh-${user.id}`,
    user: structuredClone(user),
  };
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function mockGetAllUsers(): Promise<UserDto[]> {
  return structuredClone(Array.from(mockUsers.values()));
}

export async function mockGetMasters(): Promise<UserDto[]> {
  return structuredClone(
    Array.from(mockUsers.values()).filter((u) => u.accountType === 1)
  );
}

export async function mockGetDesigners(): Promise<UserDto[]> {
  return structuredClone(
    Array.from(mockUsers.values()).filter((u) => u.accountType === 2)
  );
}

export async function mockGetUserById(id: number): Promise<UserDto> {
  return structuredClone(getOrCreateUser(id));
}

export async function mockGetMe(): Promise<UserDto> {
  const stored = TokenStore.getUser();
  if (!stored) {
    throw new Error("Не авторизован");
  }
  const user = mockUsers.get(stored.id) ?? stored;
  mockUsers.set(user.id, user);
  return structuredClone(user);
}

// ── Profiles ──────────────────────────────────────────────────────────────────

export async function mockGetProfile(userId: number): Promise<ProfileDto> {
  return structuredClone(getOrCreateProfile(userId));
}

export async function mockUpdateMyProfile(
  description: string,
  contacts: string
): Promise<void> {
  const profile = getOrCreateProfile(getCurrentUserId());
  profile.description = description;
  profile.contacts = contacts;
  profile.updatedAt = nowIso();
}

export async function mockUpdateAvatar(
  base64Data: string,
  mimeType: string
): Promise<void> {
  const profile = getOrCreateProfile(getCurrentUserId());
  profile.avatarBase64 = base64Data;
  profile.avatarMimeType = mimeType;
  profile.updatedAt = nowIso();
}

export async function mockAddImage(
  base64Data: string,
  mimeType: string
): Promise<ImageDto> {
  const profile = getOrCreateProfile(getCurrentUserId());
  const img: ImageDto = {
    id: genId(),
    base64Data,
    mimeType,
    createdAt: nowIso(),
  };
  profile.images = [...profile.images, img];
  profile.updatedAt = nowIso();
  return structuredClone(img);
}

export async function mockDeleteImage(imageId: number): Promise<void> {
  const profile = getOrCreateProfile(getCurrentUserId());
  profile.images = profile.images.filter((img) => img.id !== imageId);
  profile.updatedAt = nowIso();
}

// ── Reviews & Ratings ─────────────────────────────────────────────────────────

export async function mockGetReviews(userId: number): Promise<ReviewDto[]> {
  return structuredClone(mockReviews.get(userId) ?? []);
}

export async function mockCreateReview(
  targetUserId: number,
  rating: number,
  text: string
): Promise<ReviewDto> {
  const currentUser = TokenStore.getUser();
  const review: ReviewDto = {
    id: genId(),
    authorId: currentUser?.id ?? 999,
    authorName: currentUser?.name ?? "Гость",
    targetUserId,
    rating,
    text,
    createdAt: nowIso(),
  };

  const list = mockReviews.get(targetUserId) ?? [];
  mockReviews.set(targetUserId, [review, ...list]);
  return structuredClone(review);
}

export async function mockGetRating(userId: number): Promise<UserRatingDto> {
  const list = mockReviews.get(userId) ?? [];
  const reviewCount = list.length;
  const averageRating =
    reviewCount > 0
      ? Math.round(
          (list.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10
        ) / 10
      : 0;

  return { userId, averageRating, reviewCount };
}

export async function mockGetRatingsBatch(
  userIds: number[]
): Promise<UserRatingDto[]> {
  return Promise.all(userIds.map((id) => mockGetRating(id)));
}

export async function mockUpdateReview(
  reviewId: number,
  rating: number,
  text: string
): Promise<ReviewDto> {
  for (const [userId, list] of mockReviews.entries()) {
    const idx = list.findIndex((r) => r.id === reviewId);
    if (idx !== -1) {
      const updated: ReviewDto = { ...list[idx], rating, text };
      const next = [...list];
      next[idx] = updated;
      mockReviews.set(userId, next);
      return structuredClone(updated);
    }
  }
  throw new Error("Отзыв не найден");
}

export async function mockDeleteReview(reviewId: number): Promise<void> {
  for (const [userId, list] of mockReviews.entries()) {
    if (list.some((r) => r.id === reviewId)) {
      mockReviews.set(
        userId,
        list.filter((r) => r.id !== reviewId)
      );
      return;
    }
  }
}
