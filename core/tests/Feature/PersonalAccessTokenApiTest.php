<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * MCP 用 PAT 発行 API 撤去と、既存 Sanctum PAT の Admin 到達
 */
final class PersonalAccessTokenApiTest extends TestCase
{
    use RefreshDatabase;

    /** 旧 PAT 発行・一覧・失効 API は存在しない */
    public function test_personal_access_token_admin_routes_are_gone(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/personal-access-tokens')->assertNotFound();
        $this->postJson('/api/admin/personal-access-tokens', [
            'name' => 'content-mcp',
        ])->assertNotFound();
        $this->deleteJson('/api/admin/personal-access-tokens/1')->assertNotFound();
    }

    /** admin_session_key があっても既存 Bearer PAT で記事 API に届く */
    public function test_bearer_pat_reaches_admin_api_even_with_admin_session_key(): void
    {
        $editor = User::factory()->editor()->create([
            'admin_session_key' => 'session-key-from-prior-login',
        ]);
        $plain = $editor->createToken('legacy-pat')->plainTextToken;

        $this->withToken($plain)
            ->getJson('/api/admin/articles')
            ->assertOk();
    }
}
