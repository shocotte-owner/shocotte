'use client';

/**
 * ブラウザ(管理SPA)からコア API を叩くクライアント
 *
 * Sanctum stateful の Cookie 認証を使う。書き込み系は事前に /sanctum/csrf-cookie を
 * 取得し、XSRF-TOKEN Cookie を X-XSRF-TOKEN ヘッダに載せる
 * 実装は browserClient/ 配下
 */
export {
  fetchAdminUser,
  manuallyVerifyMemberEmail,
  type AdminUserPayload,
} from './browserClient/adminUsers';
export {
  acknowledgeAdminLoginEnrollment,
  adminLogin,
  cancelAdminLoginChallenge,
  completePasswordReset,
  confirmAdminTotpEnrollment,
  fetchAdminLoginChallenge,
  isAdminLoginChallenge,
  logout,
  memberLogin,
  memberRegister,
  recoverAdminLogin,
  requestPasswordReset,
  resendAdminLoginChallenge,
  resendMemberEmailVerification,
  startAdminTotpEnrollment,
  verifyAdminLoginChallenge,
  type AdminLoginChallenge,
  type AdminLoginResponse,
  type AuthPayload,
} from './browserClient/auth';
export {
  apiGet,
  apiMutate,
  postMultipartForm,
  uploadFile,
  uploadFiles,
} from './browserClient/http';
export {
  fetchMemberLoginHistory,
  getMemberProfile,
  memberWithdraw,
  submitMemberRegistrationLegalConsent,
  updateMemberPassword,
  updateMemberProfile,
  type MemberLoginHistoryEvent,
  type MemberRegistrationLegalConsentResult,
} from './browserClient/member';
export {
  approveOAuthAuthorization,
  denyOAuthAuthorization,
  previewOAuthAuthorization,
  type OAuthAuthorizationDecisionPayload,
  type OAuthConsentPayload,
} from './browserClient/oauthAuthorization';
export { fetchPublicSettings } from './browserClient/settings';
