<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/** 本人用セキュリティ API の操作 */
enum AdminSecurityOperation: string
{
    case State = 'state';
    case Reauthenticate = 'reauthenticate';
    case EnrollmentStart = 'enrollmentStart';
    case EnrollmentConfirm = 'enrollmentConfirm';
    case EnrollmentAcknowledge = 'enrollmentAcknowledge';
    case EmailSend = 'emailSend';
    case EmailConfirm = 'emailConfirm';
    case Regenerate = 'regenerate';
}
