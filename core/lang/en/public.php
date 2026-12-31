<?php

declare(strict_types=1);

/**
 * Public Web / member API dictionary (Public locale axis).
 */
return [
    'locales' => [
        'ja' => '日本語',
        'en' => 'English',
    ],

    'member_password' => [
        'min_chars' => 'The password must be at least :min characters.',
        'needs_letter' => 'The password must contain at least one letter.',
        'needs_number' => 'The password must contain at least one number.',
        'needs_symbol' => 'The password must contain at least one symbol.',
    ],
    'validation' => [
        'required' => 'The :attribute field is required.',
        'confirmed' => 'The :attribute field confirmation does not match.',
        'current_password' => 'The password is incorrect.',
        'string' => 'The :attribute field must be a string.',
        'email' => 'The :attribute field must be a valid email address.',
        'unique' => 'The :attribute has already been taken.',
        'max' => [
            'string' => 'The :attribute field must not be greater than :max characters.',
        ],
        'min' => [
            'string' => 'The :attribute field must be at least :min characters.',
        ],
        'attributes' => [
            'name' => 'name',
            'email' => 'email address',
            'current_password' => 'current password',
            'password' => 'password',
            'password_confirmation' => 'password confirmation',
            'token' => 'token',
        ],
    ],

    'errors' => [
        'backend_session_blocks_member' => 'Member features are unavailable while an admin session is active. Log out first.',
        'member_disabled' => 'Member features are currently unavailable.',
        'member_maintenance' => 'Member features are under maintenance. Please try again later.',
        'member_login_disabled' => 'Member login is currently disabled.',
        'member_registration_disabled' => 'Member registration is currently closed.',
        'password_reset_while_logged_in_send' => 'Password reset is unavailable while logged in. Log out first.',
        'password_reset_while_logged_in_complete' => 'Password reset is unavailable while logged in.',
        'form_not_found' => 'Form not found.',
        'page_not_found' => 'Page not found.',
        'article_not_found' => 'Article not found.',
        'content_not_found' => 'Content not found.',
        'logged_out' => 'You have been logged out.',
        'invalid_credentials' => 'The email address or password is incorrect.',
        'too_many_login_attempts' => 'Too many login attempts. Please try again in :seconds seconds.',
        'member_login_unavailable_for_backend' => 'This account cannot use member login. Use the admin login.',
        'member_account_login_stopped' => 'This account is not allowed to log in. Contact an administrator.',
        'email_verification_required' => 'Email verification is not complete. Open the link in the verification email, or send it again.',
        'reconsent_not_required' => 'Consent does not need to be given again.',
        'form_has_no_fields' => 'This form has no fields.',
        'future_date_not_allowed' => 'A future date cannot be selected.',
        'form_success_default' => 'Your message has been sent. Thank you.',
        'consent_required' => 'Please agree.',
        'password_reset_link_invalid' => 'The link is invalid or has expired. Please try again.',
    ],
];
