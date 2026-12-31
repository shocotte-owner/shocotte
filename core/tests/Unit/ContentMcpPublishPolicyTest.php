<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\McpOAuth\Enums\McpContentScope;
use App\Domain\McpOAuth\Services\ContentMcpPublishPolicy;
use App\Enums\ContentMcpSettingKey;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** {@see ContentMcpPublishPolicy} */
final class ContentMcpPublishPolicyTest extends TestCase
{
    use RefreshDatabase;

    /** 既定では公開を許さない */
    public function test_default_disallows_publish(): void
    {
        $policy = $this->app->make(ContentMcpPublishPolicy::class);

        self::assertFalse($policy->allowsPublish());
    }

    /** 設定 ON なら公開を許す */
    public function test_allows_publish_when_setting_enabled(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => ContentMcpSettingKey::AllowPublish->value],
            ['value' => '1'],
        );

        $policy = $this->app->make(ContentMcpPublishPolicy::class);

        self::assertTrue($policy->allowsPublish());
    }

    /** コンテンツ resource で不許可なら publish scope を外す */
    public function test_effective_scopes_strip_publish_when_disallowed(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => ContentMcpSettingKey::AllowPublish->value],
            ['value' => '0'],
        );

        $policy = $this->app->make(ContentMcpPublishPolicy::class);
        $resource = (string) config('mcp_oauth.resources.content.resource');
        $scopes = [
            McpContentScope::Read->value,
            McpContentScope::Write->value,
            McpContentScope::Publish->value,
        ];

        self::assertSame(
            [McpContentScope::Read->value, McpContentScope::Write->value],
            $policy->effectiveScopes($resource, $scopes),
        );
    }

    /** 許可時は publish を残す */
    public function test_effective_scopes_keep_publish_when_allowed(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => ContentMcpSettingKey::AllowPublish->value],
            ['value' => '1'],
        );

        $policy = $this->app->make(ContentMcpPublishPolicy::class);
        $resource = (string) config('mcp_oauth.resources.content.resource');
        $scopes = [
            McpContentScope::Write->value,
            McpContentScope::Publish->value,
        ];

        self::assertSame($scopes, $policy->effectiveScopes($resource, $scopes));
    }
}
