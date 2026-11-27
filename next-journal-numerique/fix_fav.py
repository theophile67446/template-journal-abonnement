import re

with open('/opt/ct/next-journal-numerique-src/src-pages/Favorites.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add import
content = content.replace(
    'import { ScrollReveal } from "@/components/ScrollReveal";',
    'import { ScrollReveal } from "@/components/ScrollReveal";\nimport { useI18n } from "@/i18n/client";'
)
# Add t hook
content = content.replace(
    'export default function Favorites() {\n  const {',
    'export default function Favorites() {\n  const { t } = useI18n();\n  const {'
)

reps = [
    ('>Ma bibliotheque<', '>{t("favorites.hero.badge")}<'),
    ('>Mes articles favoris<', '>{t("favorites.hero.title")}<'),
    ('>Articles<', '>{t("favorites.hero.stats.articles")}<'),
    ('>Premium<', '>{t("favorites.hero.stats.premium")}<'),
    ('>Rubriques<', '>{t("favorites.hero.stats.rubrics")}<'),
    ('>min<', '>{t("favorites.hero.stats.min")}<'),
    ('>Lecture<', '>{t("favorites.hero.stats.readTime")}<'),
    ('>Votre bibliotheque est vide<', '>{t("favorites.empty.title")}<'),
    ('>Decouvrir nos articles <', '>{t("favorites.empty.discoverBtn")} <'),
    ('>Tout ({count})<', '>{t("favorites.filters.all")} ({count})<'),
    ('label: "Tous"', 'label: t("favorites.filters.types.all")'),
    ('label: "Premium"', 'label: t("favorites.filters.types.premium")'),
    ('label: "Gratuits"', 'label: t("favorites.filters.types.free")'),
]

for old, new in reps:
    if old in content:
        content = content.replace(old, new)
        print(f'OK: {old[:50]}')
    else:
        print(f'MISS: {old[:50]}')

# Also handle the long string replacements
content = content.replace(
    '? "Vous n\'avez pas encore sauvegarde d\'articles. Parcourez nos rubriques et marquez vos articles preferes."',
    '? t("favorites.hero.emptyDesc")'
)
content = content.replace(
    '>Sauvegardez des articles en cliquant sur l\'icone <Bookmark className="w-4 h-4 inline text-[#E8C21A]" /> pour les retrouver ici a tout moment.<',
    '>{t("favorites.empty.desc")}<'
)

with open('/opt/ct/next-journal-numerique-src/src-pages/Favorites.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print('DONE')
