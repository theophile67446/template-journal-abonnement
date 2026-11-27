import { Metadata } from "next";
import LectureClient from "./LectureClient";

export const metadata: Metadata = {
  title: "Lecture",
  description: "Lisez votre édition numérique du Cameroon Tribune en mode confort.",
};

export default function LecturePage() {
  return <LectureClient />;
}
