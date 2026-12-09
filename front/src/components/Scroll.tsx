import { useState, useRef, useEffect } from "react";
import type { GalleryItem } from "../types/GalleryItem";

interface ImageGalleryProps {
  galleryItems: GalleryItem[];
  isEditable?: boolean;
  onDeleteItem?: (id: number) => void;
}

function ImageGallery({
  galleryItems,
  isEditable = false,
  onDeleteItem,
}: ImageGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemWidth = 380; // 360px картинка + 20px gap
  const [isInitialized, setIsInitialized] = useState(false);

  // Для режима редактирования не дублируем массив
  const loopedItems = isEditable
    ? galleryItems
    : [...galleryItems, ...galleryItems, ...galleryItems];

  const originalLength = galleryItems.length;
  const centerIndex = originalLength;

  // Инициализация - устанавливаем начальную позицию в середину (только для режима просмотра)
  useEffect(() => {
    if (containerRef.current && !isInitialized && !isEditable) {
      containerRef.current.scrollLeft = centerIndex * itemWidth;
      setIsInitialized(true);
    }
  }, [isInitialized, itemWidth, centerIndex, isEditable]);

  // Функция для плавной прокрутки
  const scrollToIndex = (index: number) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        left: index * itemWidth,
        behavior: "smooth",
      });
    }
  };

  const scrollLeft = () => {
    if (containerRef.current) {
      if (isEditable) {
        // Обычный скролл для режима редактирования
        containerRef.current.scrollBy({
          left: -itemWidth,
          behavior: "smooth",
        });
      } else {
        const currentScroll = containerRef.current.scrollLeft;
        const newScroll = currentScroll - itemWidth;
        scrollToIndex(Math.round(newScroll / itemWidth));
      }
    }
  };

  const scrollRight = () => {
    if (containerRef.current) {
      if (isEditable) {
        // Обычный скролл для режима редактирования
        containerRef.current.scrollBy({
          left: itemWidth,
          behavior: "smooth",
        });
      } else {
        const currentScroll = containerRef.current.scrollLeft;
        const newScroll = currentScroll + itemWidth;
        scrollToIndex(Math.round(newScroll / itemWidth));
      }
    }
  };

  // Обработка прокрутки для сохранения позиции (только для режима просмотра)
  const handleScroll = () => {
    if (!containerRef.current || isEditable) return;

    const currentScroll = containerRef.current.scrollLeft;
    const totalWidth = loopedItems.length * itemWidth;
    const firstThird = originalLength * itemWidth;
    const lastThird = totalWidth - firstThird;

    // Если дошли до начала - телепортируем в конец (без анимации)
    if (currentScroll < firstThird) {
      const newPosition = lastThird - (firstThird - currentScroll);
      containerRef.current.scrollLeft = newPosition;
    }
    // Если дошли до конца - телепортируем в начало (без анимации)
    else if (currentScroll > lastThird) {
      const newPosition = firstThird + (currentScroll - lastThird);
      containerRef.current.scrollLeft = newPosition;
    }
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    onDeleteItem?.(id);
  };

  return (
    <div className="flex flex-row overfow-clip items-center gap-4 h-[240px]">
      <button
        className="HeaderButton w-[50px] h-[240px] flex items-center justify-center transition-all duration-200 hover:bg-white/10"
        onClick={scrollLeft}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="1em"
          height="1em"
          viewBox="0 0 20 20"
          className="text-4xl"
        >
          <path d="M0 0h20v20H0z" fill="none" />
          <path fill="currentColor" d="m4 10l9 9l1.4-1.5L7 10l7.4-7.5L13 1z" />
        </svg>
      </button>

      <div className="relative flex-1 overflow-hidden h-[240px]">
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex flex-row items-center h-full gap-5 overflow-x-auto scroll-smooth hide-scrollbar"
          style={{
            scrollBehavior: "auto", // Важно: auto вместо smooth для телепортации
          }}
        >
          {loopedItems.map((item, index) => (
            <div
              key={isEditable ? `${item.id}` : `${item.id}-${index}`}
              className="relative flex-shrink-0 w-[360px] h-[240px] bg-gray-800 rounded-lg overflow-hidden group"
            >
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <div className="text-center text-white text-sm mt-1">
                {item.title}
              </div>

              {isEditable && (
                <button
                  onClick={(e) => handleDelete(item.id, e)}
                  className="absolute top-2 right-2 hover:bg-[#9747FF] text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="1em"
                    height="1em"
                    viewBox="0 0 24 24"
                  >
                    <path d="M0 0h24v24H0z" fill="none" />
                    <path
                      fill="none"
                      stroke="#fff"
                      stroke-width="1.5"
                      d="M7 2L2 7l5 5l-5 5l5 5l5-5l5 5l5-5l-5-5l5-5l-5-5l-5 5z"
                    />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <button
        className="HeaderButton w-[50px] h-[240px] flex items-center justify-center transition-all duration-200 hover:bg-white/10"
        onClick={scrollRight}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="1em"
          height="1em"
          viewBox="0 0 20 20"
          className="text-4xl"
        >
          <path d="M0 0h20v20H0z" fill="none" />
          <path fill="currentColor" d="M7 1L5.6 2.5L13 10l-7.4 7.5L7 19l9-9z" />
        </svg>
      </button>
    </div>
  );
}

export default ImageGallery;
