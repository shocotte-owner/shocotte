<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/** 管理ログインの結果区分 */
enum AdminLoginOutcome
{
    case Success;
    case MemberSessionConflict;
    case InvalidCredentials;
    case BackendAccessDenied;
    case LoginDisabled;
    case AlreadyLoggedIn;
    case TooManyAttempts;
    case AdditionalAuthRequired;
    case ChallengeNotFound;
    case InvalidCode;
    case Ineligible;
    case ResendTooSoon;
    case ResendUnavailable;
}
