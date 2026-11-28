import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { bannerService } from "../../services";
import { cn } from "../../utils";

/**
 * Auto-rotating image slider for the login page's left panel.
 * `full` renders it as a full-bleed background filling the parent container;
 * otherwise it's a fixed-height rounded card. Falls back to the BU logo when no slides exist.
 */
export default function BannerSlider({ fallback = "/BU-logo.jpg", full = false }) {
  const { data: banners } = useQuery({
    queryKey: ["banners"],
    queryFn: bannerService.list,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const slides = (banners || []).filter((b) => b?.image);
  const count = slides.length;
  const [idx, setIdx] = useState(0);

  // Auto-advance
  useEffect(() => {
    if (count <= 1) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % count), 4000);
    return () => clearInterval(t);
  }, [count]);

  useEffect(() => {
    if (idx >= count) setIdx(0);
  }, [count, idx]);

  const go = (dir) => {
    if (count <= 1) return;
    setIdx((i) => (i + dir + count) % count);
  };

  // No slides yet — show the logo nicely
  if (count === 0) {
    return (
      <div
        className={cn(
          "overflow-hidden bg-primary flex items-center justify-center",
          full ? "absolute inset-0" : "relative rounded-2xl ring-1 ring-white/20 h-56 sm:h-64 lg:h-72"
        )}
      >
        <img src={fallback} alt="Logo" className="max-h-[45%] max-w-[45%] object-contain opacity-90" />
      </div>
    );
  }

  const active = slides[idx];

  return (
    <div
      className={cn(
        "group overflow-hidden",
        full
          ? "absolute inset-0 z-0 bg-black"
          : "relative rounded-2xl ring-1 ring-white/20 bg-white/5 h-56 sm:h-64 lg:h-72 shadow-lg"
      )}
    >
      {/* Slides */}
      {slides.map((s, i) => (
        <img
          key={s._id}
          src={s.image}
          alt={s.title || `Slide ${i + 1}`}
          loading={i === 0 ? "eager" : "lazy"}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
            i === idx ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        />
      ))}

      {/* Caption */}
      {active?.title && (
        <div className="absolute left-0 right-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-2.5 z-[2]">
          <p className={cn("text-sm font-medium text-white drop-shadow", full && "pb-5")}>{active.title}</p>
        </div>
      )}

      {/* Arrows (visible on hover) */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-[2] rounded-full bg-black/40 text-white p-2 opacity-0 group-hover:opacity-100 hover:bg-black/60 transition-all"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-[2] rounded-full bg-black/40 text-white p-2 opacity-0 group-hover:opacity-100 hover:bg-black/60 transition-all"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Dots */}
      {count > 1 && (
        <div className={cn("absolute left-1/2 -translate-x-1/2 flex gap-1.5 z-[2]", full ? "bottom-4" : "bottom-2.5")}>
          {slides.map((s, i) => (
            <button
              key={s._id}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => setIdx(i)}
              className={cn(
                "h-1.5 rounded-full transition-all shadow-sm",
                i === idx ? "w-5 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
