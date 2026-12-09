// Маленький спиннер для кнопок во время загрузки

interface SpinnerProps {
  size?: number;
}

export function Spinner({ size = 18 }: SpinnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="animate-spin"
      style={{ display: "inline-block" }}
    >
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
      <path d="M12 2 a10 10 0 0 1 10 10" />
    </svg>
  );
}

export function LoadingScreen() {
  return (
    <div className="flex items-center justify-center py-[200px] gap-3 text-[#999] text-[20px]">
      <Spinner size={26} />
      <span>Загрузка...</span>
    </div>
  );
}
