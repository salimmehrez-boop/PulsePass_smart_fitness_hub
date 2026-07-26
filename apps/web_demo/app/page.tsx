import type { Metadata } from "next";
import { PulsePassDemo } from "./pulse-pass-demo";

export const metadata: Metadata = {
  title: "PulsePass — Démonstration corporate",
  description:
    "Démonstration installable de l’expérience PulsePass pour employés, entreprises et salles partenaires.",
};

export default function Home() {
  return <PulsePassDemo />;
}
