<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Mail\Services\TransactionalMailDefaults;
use App\Enums\TransactionalMailSettingKey;
use App\Models\Setting;
use Database\Seeders\DefaultMailSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** メール設定初回シード */
class DefaultMailSettingsSeederTest extends TestCase
{
    use RefreshDatabase;

    /** 空のメール設定キーに製品既定が入る */
    public function test_seeds_product_defaults_into_empty_keys(): void
    {
        $this->seed(DefaultMailSettingsSeeder::class);

        $subject = Setting::query()
            ->where('key', TransactionalMailSettingKey::PasswordResetSubject->value)
            ->value('value');

        $this->assertSame(
            TransactionalMailDefaults::values()[TransactionalMailSettingKey::PasswordResetSubject->value],
            $subject,
        );
        $this->assertNotSame('', trim((string) $subject));
        $decoded = json_decode((string) $subject, true);
        $this->assertIsArray($decoded);
        $this->assertArrayHasKey('ja', $decoded);
        $this->assertArrayHasKey('en', $decoded);
    }

    /** すでに値が入っているキーは上書きしない */
    public function test_does_not_overwrite_custom_values(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::PasswordResetSubject->value],
            [
                'value' => 'CUSTOM SUBJECT',
                'public_visible' => false,
            ],
        );

        $this->seed(DefaultMailSettingsSeeder::class);

        $this->assertSame(
            'CUSTOM SUBJECT',
            Setting::query()
                ->where('key', TransactionalMailSettingKey::PasswordResetSubject->value)
                ->value('value'),
        );
    }
}
