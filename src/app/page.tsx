import { Header } from "@/sections/Header";
import { Hero } from "@/sections/Hero";
import { Pieces } from "@/sections/Pieces";
import { Solve } from "@/sections/Solve";
import { Range } from "@/sections/Range";
import { Finishes } from "@/sections/Finishes";
import { Desk } from "@/sections/Desk";
import { Buy } from "@/sections/Buy";
import { Footer } from "@/sections/Footer";
import { Journey } from "@/journey/Journey";

export default function Home() {
  return (
    <>
      <a href="#range" className="skip">Skip to the range</a>
      <Header />
      <Journey />
      <main>
        <Hero />
        <Pieces />
        <Solve />
        <Range />
        <Finishes />
        <Desk />
        <Buy />
      </main>
      <Footer />
    </>
  );
}
