/** 送付先フォーム（氏名・メール・郵便番号＋住所＋任意の国）の Wire 形 */
export type PublicEcMemberShippingProfile = {
  name: string | null;
  email: string | null;
  shippingPostalCode: string | null;
  shippingAddressLine1: string | null;
  shippingCountry: string | null;
  postalLookupAvailable: boolean;
  defaultCountryCode: string;
  /** 国コードをキー、言語ごとの国名を値にした一覧 */
  shippingCountryOptions: Record<string, Record<string, string>>;
};

/** 住所欄だけ（チェックアウト送付先と共有） */
export type EcShippingAddressFormValues = Pick<
  PublicEcMemberShippingProfile,
  'shippingPostalCode' | 'shippingAddressLine1' | 'shippingCountry'
>;

/** 未登録時の空プロフィール */
export const emptyEcMemberShippingProfile: PublicEcMemberShippingProfile = {
  name: null,
  email: null,
  shippingPostalCode: null,
  shippingAddressLine1: null,
  shippingCountry: null,
  postalLookupAvailable: false,
  defaultCountryCode: 'JP',
  shippingCountryOptions: { JP: { ja: '日本', en: 'Japan' } },
};
