@php use App\Domain\Mail\Support\TransactionalMailHtml; @endphp
{{ $mail->siteName }}

{!! TransactionalMailHtml::plain($mail->introHtml) !!}

@foreach ($mail->rows as $row)
    {{ $row['label'] }}: {!! TransactionalMailHtml::plain($row['value']) !!}

@endforeach
@if ($mail->action !== null)
    {{ $mail->action->label }}: {{ $mail->action->url }}

@endif
@if (TransactionalMailHtml::plain($mail->footerHtml) !== '')
    {!! TransactionalMailHtml::plain($mail->footerHtml) !!}

@endif
@if (TransactionalMailHtml::plain($mail->transactionalFooterHtml) !== '')
    {!! TransactionalMailHtml::plain($mail->transactionalFooterHtml) !!}
@endif
