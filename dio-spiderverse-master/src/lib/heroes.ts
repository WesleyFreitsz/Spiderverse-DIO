import { IHeroData } from "@/interfaces/heroes";
import data from "./json/heroes.json";

export function getData(): IHeroData[] {
  return data;
}
