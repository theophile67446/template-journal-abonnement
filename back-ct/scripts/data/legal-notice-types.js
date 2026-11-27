'use strict';

module.exports = [
  {
    code: 'creation-societe',
    label: 'Création de société',
    description: 'Publication de l’acte constitutif et des statuts lors de la création d’une société commerciale.',
    priceFcf: 75000,
    order: 1,
  },
  {
    code: 'modification-statuts',
    label: 'Modification de statuts',
    description: 'Publication des modifications statutaires adoptées par l’assemblée générale.',
    priceFcf: 65000,
    order: 2,
  },
  {
    code: 'changement-dirigeant',
    label: 'Changement de dirigeant',
    description: 'Annonce de nomination, révocation ou démission d’un administrateur ou gérant.',
    priceFcf: 55000,
    order: 3,
  },
  {
    code: 'dissolution',
    label: 'Dissolution / liquidation',
    description: 'Publication des décisions de dissolution et désignation du liquidateur.',
    priceFcf: 70000,
    order: 4,
  },
  {
    code: 'avis-citation',
    label: 'Avis de citation',
    description: 'Convocation judiciaire ou mise en demeure publiée conformément aux exigences légales.',
    priceFcf: 85000,
    order: 5,
  },
  {
    code: 'fusion-scission',
    label: 'Fusion / scission',
    description: 'Publication des opérations de restructuration entre personnes morales.',
    priceFcf: 95000,
    order: 6,
  },
];
