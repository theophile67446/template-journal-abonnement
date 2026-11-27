'use strict';

const editions = [];

// Featured
editions.push(
  { editionId: 'ct-12845', editionNumber: 'N° 12.845 / 4064', publishDate: '2026-03-28', pages: 32, price: 400, publication: 'Cameroon Tribune', fileSize: '12.4 MB', isPremium: true, coverImage: '/images/ct.jpeg' },
  { editionId: 'ct-12844', editionNumber: 'N° 12.844 / 4063', publishDate: '2026-03-27', pages: 28, price: 400, publication: 'Cameroon Tribune', fileSize: '10.8 MB', isPremium: true, coverImage: '/images/ct.jpeg' },
  { editionId: 'nyanga-154', editionNumber: 'N° 154', publishDate: '2026-03-01', pages: 64, price: 1000, publication: 'Nyanga', fileSize: '24.2 MB', isPremium: true, coverImage: '/images/ct.jpeg' },
  { editionId: 'ctw-840', editionNumber: 'Édition Spéciale Weekend', publishDate: '2026-03-21', pages: 40, price: 500, publication: 'CT Weekend', fileSize: '15.1 MB', isPremium: true, coverImage: '/images/ct.jpeg' },
);

// Archive
for (let i = 1; i <= 20; i++) {
  const d = new Date(2026, 2, 26 - i);
  if (d.getDay() === 0) continue;
  const iso = d.toISOString().split('T')[0];
  editions.push({
    editionId: `ct-${12844 - i}`,
    editionNumber: `N° ${12844 - i} / ${4063 - i}`,
    publishDate: iso,
    pages: 32,
    price: 400,
    publication: 'Cameroon Tribune',
    fileSize: '11.5 MB',
    isPremium: true,
    coverImage: '/images/ct.jpeg',
  });
}

module.exports = editions;
