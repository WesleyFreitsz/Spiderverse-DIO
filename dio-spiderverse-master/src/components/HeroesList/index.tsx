"use client";

import { spidermanFont } from "@/fonts";
import { IHeroData} from "@/interfaces/heroes";
import HeroPicture from "../HeroPicture";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

interface IProps {
  heroes: IHeroData[];
}

const heroHeights: Record<string, string> = {
  "spider-man-616": "lg:h-[360px]",
  "spider-woman-65": "lg:h-[300px]",
  "spider-man-1610": "lg:h-[324px]",
  "sp-dr-14512": "lg:h-[324px]",
  "spider-ham-8311": "lg:h-[146px]",
  "spider-man-90214": "lg:h-[376px]",
  "spider-man-928": "lg:h-[360px]",
};

export default function HeroesList({ heroes }: IProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <h1 className={`${spidermanFont.className} text-[clamp(3rem,22vw,26rem)] leading-none`}>
        Personagens
      </h1>
      <section aria-label="Personagens" className="grid w-full max-w-[1520px] grid-cols-3 items-end gap-2 px-4 pb-8 sm:grid-cols-4 lg:-mt-[9vw] lg:grid-cols-7">
        {heroes.map((hero) => (
          <motion.div
            className={`h-32 min-w-0 sm:h-48 ${heroHeights[hero.id] ?? ""}`}
            key={hero.id}
            whileHover={reduceMotion ? undefined : { scale: 1.12, zIndex: 1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          >
            <Link className="block h-full rounded" href={`/hero/${hero.id}`}>
              <HeroPicture hero={hero} />
            </Link>
          </motion.div>
        ))}
      </section>
    </>
  )
}
