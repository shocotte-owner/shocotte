<?php

declare(strict_types=1);

return [

    'shared' => [
        'footer_html' => '<p>This message was sent automatically by the system.</p>',
    ],

    'password_reset' => [
        'subject' => '[{{site_name}}] Reset your password',
        'intro_html' => '<p>Hello {{email}},</p><p>We received a request to reset your password. Use the button below to choose a new password.</p><p>If you did not request this, you can ignore this email.</p>',
        'action_label' => 'Reset password',
        'action_url_hint' => 'If the button does not work, paste this URL into your browser:',
        'footer_html' => '<p>If the link has expired, request a new password reset.</p>',
    ],

    'form_confirmation' => [
        'subject' => '[{{site_name}}] {{form_title}} — submission received',
        'intro_html' => '<p>We received your submission for “{{form_title}}”.</p><p>Your answers:</p>',
        'footer_html' => '',
    ],

    'email_verification' => [
        'subject' => '[{{site_name}}] Confirm your email address',
        'intro_html' => '<p>Hello {{email}},</p><p>Thanks for registering. Use the button below to confirm your email address.</p>',
        'action_label' => 'Confirm email address',
        'action_url_hint' => 'If the button does not work, paste this URL into your browser:',
        'footer_html' => '<p>If you did not create an account, you can ignore this email.</p>',
    ],

    'withdrawal' => [
        'subject' => '[{{site_name}}] Your membership has been cancelled',
        'intro_html' => '<p>Hello {{name}},</p><p>Your membership for {{email}} has been cancelled. Thank you for using our service.</p>',
        'footer_html' => '<p>This message confirms your cancellation. No reply is needed.</p>',
    ],

    'admin_two_factor' => [
        'reset_subject' => 'Your admin two-factor authentication was reset',
        'reset_line' => 'The superuser reset your admin two-factor authentication. Obtain the recovery code through the contact method used to verify your identity. Contact the site administrator if this was not you.',
        'restored_subject' => 'An admin recovery code was used',
        'restored_line' => 'A recovery code issued by the superuser was used for your admin account. Contact the site administrator if this was not you.',

        'regenerated_subject' => 'Admin recovery codes regenerated',
        'regenerated_line' => 'Your personal recovery codes were regenerated. Previous codes no longer work. Contact your administrator if you did not request this.',
        'security_recovery_used_subject' => 'A recovery code was used for reauthentication',
        'security_recovery_used_line' => 'A personal recovery code was used to confirm a security action in the admin area. Change your password if this was not you.',

        'recovery_used_subject' => 'An admin recovery code was used',
        'recovery_used_line' => 'A personal recovery code was used to sign in to your admin account. If this was not you, change your password and regenerate the remaining codes.',
        'enrollment_code_subject' => 'Your admin verification code',
        'enrollment_code_line' => 'Your confirmation code for first-time admin setup is :code. It expires in :minutes minutes.',
        'enrolled_subject' => 'Admin two-factor authentication is now enabled',
        'enrolled_line' => 'Your authenticator app is now registered for the admin area. The recovery codes shown in the browser are not included in this email.',
        'login_code_subject' => 'Your admin sign-in code',
        'login_code_line' => 'Your code to sign in to the admin area is :code. It expires in :minutes minutes.',
    ],

];
