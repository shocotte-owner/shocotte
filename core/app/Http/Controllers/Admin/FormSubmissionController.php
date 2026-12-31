<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\FormBuilder\Actions\ListAdminFormSlugOptionsAction;
use App\Domain\FormBuilder\Actions\MarkFormSubmissionViewedAction;
use App\Domain\FormBuilder\Actions\PaginateAdminFormSubmissionsAction;
use App\Domain\FormBuilder\Dto\AdminFormSubmissionListCriteria;
use App\Http\Resources\FormSubmissionResource;
use App\Models\FormSubmission;
use App\Support\AdminListPerPage;
use App\Support\AdminListQuery;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理: フォーム受信（JSON）。許可は ability:inbox.view
 */
readonly class FormSubmissionController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminFormSubmissionsAction $paginateAdminFormSubmissions 受信一覧.
     * @param  MarkFormSubmissionViewedAction     $markFormSubmissionViewed     既読化.
     * @param  ListAdminFormSlugOptionsAction     $listAdminFormSlugOptions     フォーム slug 候補.
     */
    public function __construct(
        private PaginateAdminFormSubmissionsAction $paginateAdminFormSubmissions,
        private MarkFormSubmissionViewedAction $markFormSubmissionViewed,
        private ListAdminFormSlugOptionsAction $listAdminFormSlugOptions,
    ) {}

    /**
     * 受信一覧（ページネーション）。through() で各要素だけ Resource 整形する。
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function index(Request $request): JsonResponse
    {
        $submissions = $this->paginateAdminFormSubmissions->execute(
            self::listCriteria($request),
            AdminListPerPage::resolve($request),
        );

        $submissions->through(fn (FormSubmission $submission) => FormSubmissionResource::make($submission)->resolve());

        return ApiCase::json($submissions);
    }

    /** フィルタ用のフォーム slug 一覧（slug / title） */
    public function formSlugs(): JsonResponse
    {
        return ApiCase::json($this->listAdminFormSlugOptions->execute()->all());
    }

    /**
     * 受信 1 件の詳細。開いた時点で未読なら既読化する。
     *
     * 詳細を開く = 内容を確認した、とみなして viewed_at を打刻する（メールの開封相当）。
     * すでに既読なら初回の打刻時刻を保持したいので上書きしない。

     *
     * @param  FormSubmission $formSubmission 対象フォーム送信.
     */
    public function show(FormSubmission $formSubmission): JsonResponse
    {
        $formSubmission = $this->markFormSubmissionViewed->execute($formSubmission);

        return response()->json(FormSubmissionResource::make($formSubmission)->resolve());
    }

    /**
     * HTTPクエリを受信一覧条件へ変換する
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function listCriteria(Request $request): AdminFormSubmissionListCriteria
    {
        return new AdminFormSubmissionListCriteria(
            formSlug: AdminListQuery::text($request, 'formSlug'),
            sort: AdminListQuery::text($request, 'sort'),
            dir: AdminListQuery::dir($request),
        );
    }
}
