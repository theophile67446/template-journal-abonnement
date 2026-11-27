import { Metadata } from "next";
import UserKiosk from "@/components/pages/user/UserKiosk";

type Props = { params: Promise<{ type: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { type } = await params;
    const label = type.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
        title: `Kiosque ${label}`,
        description: `Parcourez les éditions numériques de ${label}.`,
    };
}

export default async function KiosqueTypePage({ params }: Props) {
    const { type } = await params;
    return <UserKiosk typeCode={type} />;
}
