import { useState, useRef, useEffect } from "react";
import "./Header.css";

import { useNavigate } from "react-router-dom";


function HeaderButton1() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const closeDropdown = () => {
    setIsOpen(false);
  };

  // Закрывать dropdown при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="dropdown-container " ref={dropdownRef}>
      {/* Круглая кнопка */}
      <button className={`dropdown-button  ${isOpen ? "dropdown-button-active" : ""}`} onClick={toggleDropdown}>
        <div className="dropdown-icon pt-1.5">☰</div>
      </button>

      {/* Выпадающее меню */}
      {isOpen && (
        <div className="dropdown-menu text-[24px]">
          <button className="dropdown-item" onClick={() => { closeDropdown(); navigate("/chats"); }}>
            <span className="item-icon"></span> Чаты
          </button>
          <button className="dropdown-item " onClick={() => { closeDropdown(); navigate("/bookings"); }}>
            <span className="item-icon"></span> Мои сеансы
          </button>
          <button className="dropdown-item" onClick={() => { closeDropdown(); navigate("/questions"); }}>
            <span className="item-icon"></span> Вопросы
          </button>
        </div>
      )}
    </div>
  );
}

export default HeaderButton1;