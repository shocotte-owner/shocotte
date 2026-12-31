@php use App\Domain\Mail\Support\TransactionalMailHtml; @endphp
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>{{ $mail->subject }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">{{ $mail->preheader }}</div>
<table role="presentation" style="width:100%;border-collapse:collapse;border-spacing:0;background-color:#f3f4f6;">
    <tr>
        <td style="padding:32px 16px;text-align:center;">
            <table role="presentation"
                   style="width:100%;max-width:560px;margin:0 auto;border-collapse:collapse;border-spacing:0;">
                <tr>
                    <td style="height:4px;line-height:4px;font-size:0;background-color:{{ $mail->accentColor }};border-radius:4px 4px 0 0;">
                        &nbsp;
                    </td>
                </tr>
                <tr>
                    <td style="background-color:#ffffff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;padding:28px 28px 24px;text-align:left;">
                        <p style="margin:0 0 16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:13px;font-weight:600;color:#6b7280;letter-spacing:0.03em;">
                            {{ $mail->siteName }}
                        </p>
                        <div style="font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2937;">
                            {!! TransactionalMailHtml::fragment($mail->introHtml) !!}
                        </div>

                        @if (count($mail->rows) > 0)
                            <table role="presentation"
                                   style="width:100%;margin:20px 0 0;border-collapse:collapse;border-spacing:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:14px;line-height:1.5;color:#1f2937;">
                                @foreach ($mail->rows as $row)
                                    <tr>
                                        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;width:36%;color:#6b7280;font-weight:600;">{{ $row['label'] }}</td>
                                        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;">{!! TransactionalMailHtml::fragment($row['value']) !!}</td>
                                    </tr>
                                @endforeach
                            </table>
                        @endif

                        @if ($mail->action !== null)
                            <table role="presentation"
                                   style="width:auto;margin:24px 0 0;border-collapse:collapse;border-spacing:0;">
                                <tr>
                                    <td style="border-radius:6px;background-color:{{ $mail->accentColor }};">
                                        <a href="{{ $mail->action->url }}" target="_blank" rel="noopener"
                                           style="display:inline-block;padding:12px 24px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">{{ $mail->action->label }}</a>
                                    </td>
                                </tr>
                            </table>
                            @if ($mail->action->urlHint !== '')
                                <p style="margin:12px 0 0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.5;color:#6b7280;">
                                    {{ $mail->action->urlHint }}
                                </p>
                                <p style="margin:4px 0 0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.5;color:#9ca3af;word-break:break-all;">
                                    {{ $mail->action->url }}
                                </p>
                            @endif
                        @endif

                        @if (TransactionalMailHtml::plain($mail->footerHtml) !== '')
                            <div style="margin:24px 0 0;padding-top:20px;border-top:1px solid #e5e7eb;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:14px;line-height:1.55;color:#6b7280;">
                                {!! TransactionalMailHtml::fragment($mail->footerHtml) !!}
                            </div>
                        @endif

                        @if (TransactionalMailHtml::plain($mail->transactionalFooterHtml) !== '')
                            <div style="margin:20px 0 0;padding-top:20px;border-top:1px solid #e5e7eb;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:11px;line-height:1.5;color:#9ca3af;">
                                {!! TransactionalMailHtml::fragment($mail->transactionalFooterHtml) !!}
                            </div>
                        @endif
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
