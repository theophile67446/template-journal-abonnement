import { Metadata } from "next";
import AdminEditions from "@/components/pages/admin/AdminEditions";

type Props = { params: Promise<{ type: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { type } = await params;
    const label = type.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
        title: `Éditions ${label} - Administration`,
        description: `Gérez les éditions numériques de ${label}.`,
    };
}

export default async function EditionTypePage({ params }: Props) {
    const { type } = await params;
    return <AdminEditions typeCode={type} />;
}
