{{ $siteName }}

「{{ $formTitle }}」への送信を受け付けました。

@foreach ($rows as $row)
{{ $row['label'] }}: {{ $row['value'] }}

@endforeach
@if (trim($footerPlain) !== '')

{{ $footerPlain }}
@endif
