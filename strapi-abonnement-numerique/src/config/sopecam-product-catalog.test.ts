import { describe, expect, it } from 'vitest';
import {
  SOPECAM_PRODUCT_CATALOG,
  findSopecamProduct,
  isValidSopecamProductCode,
} from './sopecam-product-catalog';

describe('sopecam-product-catalog', () => {
  it('expose tous les produits sélectionnables Annexe A', () => {
    expect(SOPECAM_PRODUCT_CATALOG.length).toBe(33);
  });

  it('a des codes uniques', () => {
    const codes = SOPECAM_PRODUCT_CATALOG.map((product) => product.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('findSopecamProduct retourne un produit abonnement connu', () => {
    const product = findSopecamProduct('ABO-PREMIUM-ANNUEL');
    expect(product).toBeDefined();
    expect(product?.category).toBe('abonnement');
    expect(product?.priceLabel).toBe('100 000 FCFA HT');
  });

  it('findSopecamProduct retourne une ligne pub Meta', () => {
    const product = findSopecamProduct('PUB-VISUEL-SIMPLE-CT');
    expect(product?.category).toBe('pub_meta');
    expect(product?.tableGroup).toBe('pub_meta');
  });

  it('findSopecamProduct retourne une prestation', () => {
    const product = findSopecamProduct('PREST-COUVERTURE-MEDIA');
    expect(product?.category).toBe('prestation');
  });

  it('findSopecamProduct retourne une offre spéciale', () => {
    const product = findSopecamProduct('PUB-OFFRES-SPECIALES');
    expect(product?.category).toBe('offre_speciale');
  });

  it('findSopecamProduct ignore les espaces', () => {
    expect(findSopecamProduct('  ABO-NYANGA-MENSUEL  ')?.code).toBe('ABO-NYANGA-MENSUEL');
  });

  it('findSopecamProduct retourne undefined pour un code inconnu', () => {
    expect(findSopecamProduct('FAKE-PRODUCT')).toBeUndefined();
    expect(findSopecamProduct('')).toBeUndefined();
    expect(isValidSopecamProductCode('FAKE-PRODUCT')).toBe(false);
  });

  it('couvre tous les tarifs abonnement numérique Annexe A', () => {
    const aboCodes = SOPECAM_PRODUCT_CATALOG.filter((p) => p.category === 'abonnement').map(
      (p) => p.code
    );
    expect(aboCodes).toHaveLength(17);
    expect(aboCodes).toContain('ABO-PREMIUM-ANNUEL');
    expect(aboCodes).toContain('ABO-PACK3T-TRIM');
  });

  it('couvre toutes les lignes pub Meta Annexe A', () => {
    const pubCodes = SOPECAM_PRODUCT_CATALOG.filter(
      (p) => p.category === 'pub_meta' || p.tableGroup === 'pub_meta'
    ).map((p) => p.code);
    expect(pubCodes.length).toBeGreaterThanOrEqual(10);
    expect(pubCodes).toContain('PUB-PUBLI-REPORTAGE-CT');
  });
});
