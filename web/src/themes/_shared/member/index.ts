import type { ThemeMemberPages } from '@/themes/_shared/contracts';
import { AccountMemberPage } from './AccountMemberPage';
import { ForgotPasswordMemberPage } from './ForgotPasswordMemberPage';
import { LoginMemberPage } from './LoginMemberPage';
import { RegisterMemberPage } from './RegisterMemberPage';
import { ResetPasswordMemberPage } from './ResetPasswordMemberPage';

/** テーマ未指定時の会員ページフォールバック */
export const defaultMemberPages: ThemeMemberPages = {
  login: LoginMemberPage,
  register: RegisterMemberPage,
  forgotPassword: ForgotPasswordMemberPage,
  resetPassword: ResetPasswordMemberPage,
  account: AccountMemberPage,
};
