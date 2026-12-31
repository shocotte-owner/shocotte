<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

/**
 * MCP 用 PAT 発行 artisan の撤去
 */
final class IssuePersonalAccessTokenCommandTest extends TestCase
{
    /** 個人アクセストークン発行コマンドは登録されない */
    public function test_issue_personal_access_token_command_is_unregistered(): void
    {
        $this->assertArrayNotHasKey(
            'shocotte:issue-personal-access-token',
            Artisan::all(),
        );
    }
}
