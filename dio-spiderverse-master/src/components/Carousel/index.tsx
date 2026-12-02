"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { IHeroData } from "@/interfaces/heroes";
import HeroDetails from "../HeroDetails";
import HeroPicture from "../HeroPicture";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "framer-motion";

interface CarouselProps {
  heroes: IHeroData[];
  initialIndex: number;
}

enum Position {
  FRONT = 0,
  MIDDLE = 1,
  BACK = 2,
}

const gestureThreshold = 40;
const wheelPause = 180;
const slideVariants = {
  exit: (direction: number) => ({ x: `${-direction * 30}%`, opacity: 0 }),
};

export default function Carousel({ heroes, initialIndex }: CarouselProps) {
  const [{ activeIndex, direction }, setSelection] = useState({ activeIndex: initialIndex, direction: 1 });
  const pointerStart = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const previousIndex = (activeIndex + heroes.length - 1) % heroes.length;
  const nextIndex = (activeIndex + 1) % heroes.length;
  const activeHero = heroes[activeIndex];
  const visibleItems = [heroes[previousIndex], activeHero, heroes[nextIndex]];

  useEffect(() => {
    const root = document.documentElement;
    root.style.backgroundImage = `url("/spiders/${activeHero.id}-background.png")`;
    return () => {
      root.style.removeProperty("background-image");
    };
  }, [activeHero.id]);

  function changeHero(direction: number) {
    const index = direction < 0 ? previousIndex : nextIndex;
    setSelection({ activeIndex: index, direction });
    window.history.replaceState(null, "", `/hero/${heroes[index].id}`);
  }

  const changeHeroFromWheel = useEffectEvent(changeHero);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let lastWheelTime = -Infinity;
    let distance = 0;
    let didNavigate = false;

    function handleWheel(event: WheelEvent) {
      if (event.ctrlKey) return;

      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (delta === 0) return;

      event.preventDefault();
      if (event.timeStamp - lastWheelTime >= wheelPause) {
        distance = 0;
        didNavigate = false;
      }
      lastWheelTime = event.timeStamp;
      if (didNavigate) return;

      distance += event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? delta : Math.sign(delta) * gestureThreshold;
      if (Math.abs(distance) < gestureThreshold) return;

      didNavigate = true;
      changeHeroFromWheel(Math.sign(distance));
    }

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, []);

  function resetDrag() {
    if (pointerStart.current === null) return;
    pointerStart.current = null;
    animate(dragX, 0, { duration: reduceMotion ? 0 : 0.18 });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragX.stop();
    pointerStart.current = event.clientX;
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || pointerStart.current === null) return;
    dragX.set((event.clientX - pointerStart.current) * 0.25);
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || pointerStart.current === null) return;
    const distance = event.clientX - pointerStart.current;
    resetDrag();
    if (Math.abs(distance) >= gestureThreshold) changeHero(-Math.sign(distance));
  }

  return (
    <main className="grid gap-6 px-4 py-8 sm:px-8 md:grid-cols-2 lg:gap-12">
      <div className="min-w-0">
        <div
          ref={stageRef}
          className="
            relative h-[min(64vw,320px)] overflow-hidden rounded md:h-[min(60vh,640px)]
            cursor-grab touch-pan-y select-none active:cursor-grabbing
          "
          role="region"
          aria-label="Carrossel de personagens"
          aria-describedby="carousel-instructions"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            changeHero(event.key === "ArrowLeft" ? -1 : 1);
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={resetDrag}
          onLostPointerCapture={resetDrag}
        >
          <motion.div className="pointer-events-none relative h-full" style={{ x: dragX }} aria-hidden="true">
            <AnimatePresence initial={false} mode="popLayout" custom={direction}>
              {visibleItems.map((item, position) => {
                const styles = getItemStyles(position);
                return (
                  <motion.div
                    key={item.id}
                    className="absolute h-full w-3/5"
                    transition={{ duration: reduceMotion ? 0 : 0.4 }}
                    initial={{ ...styles, x: `${direction * 30}%`, opacity: 0 }}
                    animate={{ ...styles, x: 0 }}
                    exit="exit"
                    variants={slideVariants}
                  >
                    <HeroPicture hero={item} hasNewPosition />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
        <p id="carousel-instructions" className="mt-2 text-center text-sm">
          Arraste para os lados, role sobre as imagens ou use as setas do teclado.
        </p>
      </div>
      <div className="min-w-0 rounded bg-slate-950/75 p-4">
        <HeroDetails data={activeHero} />
      </div>
      <p className="sr-only" aria-live="polite">{activeHero.name}, universo {activeHero.universe}</p>
    </main>
  )
}

const getItemStyles = (position: Position) => {
  if (position === Position.FRONT) {
    return {
      left: "0%",
      filter: "blur(10px)",
      scale: 0.9,
      top: "0%",
      opacity: 0.7,
      zIndex: 2,
    };
  }

  if (position === Position.MIDDLE) {
    return {
      left: "20%",
      filter: "blur(0px)",
      scale: 1,
      top: "0%",
      opacity: 1,
      zIndex: 3,
    };
  }

  return {
    filter: "blur(10px)",
    scale: 0.6,
    left: "40%",
    opacity: 0.8,
    zIndex: 1,
    top: "0%",
  };
};
