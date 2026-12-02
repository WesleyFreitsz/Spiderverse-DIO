import Carousel from "@/components/Carousel";
import { getData } from "@/lib/heroes";
import { notFound } from "next/navigation";

export const dynamicParams = false;

export function generateStaticParams() {
  return getData().map(({ id }) => ({ id }));
}

export default async function Hero({ params }: PageProps<"/hero/[id]">) {
  const { id } = await params;
  const heroes = getData();
  const activeIndex = heroes.findIndex((hero) => hero.id === id);
  if (activeIndex === -1) notFound();
  return <Carousel key={id} heroes={heroes} initialIndex={activeIndex} />;
}
