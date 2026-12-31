import type {
  AuthUser,
  MemberRegistrationLegalMandatedVersion,
} from '@/lib/types';

/** ログイン／me の user が規約再同意を必要とするか */
export function loginUserRequiresLegalReconsent(
  user: AuthUser | null | undefined,
): boolean {
  return user?.memberRegistrationLegalReconsentRequired === true;
}

/** mandate 版スナップショット（無い・不要なら null） */
export function mandatedLegalVersionFromUser(
  user: AuthUser | null | undefined,
): MemberRegistrationLegalMandatedVersion | null {
  if (!loginUserRequiresLegalReconsent(user)) {
    return null;
  }
  return user?.memberRegistrationLegalMandatedVersion ?? null;
}
