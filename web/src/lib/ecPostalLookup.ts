/** 公開郵便番号検索の 1 候補 */
export type PublicEcPostalAddress = {
  postalCode: string;
  addressLine: string;
};

/** 公開郵便番号検索の応答 */
export type PublicEcPostalLookup = {
  addresses: PublicEcPostalAddress[];
};
