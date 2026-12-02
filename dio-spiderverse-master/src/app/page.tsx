import HeroesList from "@/components/HeroesList"
import { getData } from "@/lib/heroes";

export default function Home() {
  const heroes = getData();
  return (
    <main className="flex items-center flex-col relative">
      <HeroesList heroes={heroes} />
    </main>
  )
}

