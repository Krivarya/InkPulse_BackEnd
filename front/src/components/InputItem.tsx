// components/InputItem.tsx
import { useState, type InputHTMLAttributes } from "react";

interface InputItemProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  required?: boolean;
}

function InputItem({
  label,
  error,
  required = false,
  id,
  type = "text",
  value,
  onChange,
  onBlur,
  ...props
}: InputItemProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [hasValue, setHasValue] = useState(false);

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    setHasValue(e.target.value !== "");
    onBlur?.(e);
  };

  const inputId = id || `input-${label.toLowerCase().replace(/\s/g, "-")}`;

  return (
    <div className="relative mb-4 w-full">
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={`
          w-full px-4 py-3 rounded-4xl focus:outline-none focus:ring-2 transition-all duration-200
          bg-[#1E1E24] border-gray-700 text-white focus:border-[#9747FF] focus:ring-purple-500/20
          ${
            error
              ? "border-red-500 focus:border-red-500 "
              : "border-gray-700"
          }
        `}
        placeholder=" "
        {...props}
      />
      <label
        htmlFor={inputId}
        className={`
          absolute left-4 transition-all duration-200 pointer-events-none
          ${
            isFocused || hasValue || value
              ? "text-xs -top-2 px-1 bg-none"
              : "text-gray-500 top-3 bg-none"
          }
          ${!error && (isFocused || hasValue) ? "text-purple-400" : ""}
          
        `}
      >
        {label}
        {required && <span className="ml-1">*</span>}
      </label>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export default InputItem;
