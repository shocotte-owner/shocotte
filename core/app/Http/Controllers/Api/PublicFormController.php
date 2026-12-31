<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\FormBuilder\Actions\ShowPublicFormAction;
use App\Domain\FormBuilder\Actions\SubmitPublicFormAction;
use App\Domain\FormBuilder\Dto\SubmitPublicFormInput;
use App\Domain\FormBuilder\Exceptions\InvalidFormSubmission;
use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Page\Dto\PublicPageViewer;
use App\Domain\Page\Exceptions\PageNotFound;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Http\Requests\PublicFormSubmitRequest;
use App\Http\Resources\PublicFormResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 公開フォームの定義取得と送信受付
 */
readonly class PublicFormController
{
    /**
     * 依存注入
     *
     * @param ShowPublicFormAction       $showPublicForm       公開フォーム表示
     * @param SubmitPublicFormAction     $submitPublicForm     公開フォーム送信
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ShowPublicFormAction $showPublicForm,
        private SubmitPublicFormAction $submitPublicForm,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 公開フォーム定義の取得。閲覧不可・未存在は 404
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $slug    URL スラッグ
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        try {
            $form = $this->showPublicForm->execute(
                $slug,
                new PublicPageViewer(
                    $request->user() !== null,
                    $this->resolveVisitorLocale->execute($request),
                ),
            );
        } catch (PageNotFound) {
            return response()->json(['message' => __('public.errors.form_not_found')], 404);
        }

        return response()->json(PublicFormResource::make($form)->resolve());
    }

    /**
     * 公開フォームの送信受付。閲覧不可・未存在は 404
     *
     * @param PublicFormSubmitRequest $request 送信リクエスト
     * @param string                  $slug    URL スラッグ
     *
     * @throws Throwable フォーム送信処理が失敗した場合.
     */
    public function submit(PublicFormSubmitRequest $request, string $slug): JsonResponse
    {
        try {
            /** @var array<string, mixed> $payload */
            $payload = $request->all();
            $message = $this->submitPublicForm->execute(new SubmitPublicFormInput(
                slug: $slug,
                viewer: new PublicSiteViewer(
                    $request->user() !== null,
                    $this->resolveVisitorLocale->execute($request),
                ),
                payload: $payload,
            ));
        } catch (PageNotFound) {
            return response()->json(['message' => __('public.errors.form_not_found')], 404);
        } catch (InvalidFormSubmission $exception) {
            throw ValidationException::withMessages($exception->errors);
        }

        return response()->json([
            'message' => $message,
        ], 201);
    }
}
