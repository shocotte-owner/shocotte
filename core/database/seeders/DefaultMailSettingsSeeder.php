<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domain\Mail\Services\TransactionalMailDefaults;
use App\Domain\Setting\Services\SettingWriteService;
use App\Models\Setting;
use App\Support\SiteSettings;
use Illuminate\Database\Seeder;

/**
 * トランザクションメール設定の初回既定値
 *
 * 空欄のキーだけ埋める（再シードで管理者が書いた文面を潰さない）
 */
class DefaultMailSettingsSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        app(SettingWriteService::class)->ensureRegisteredKeysExist();

        foreach (TransactionalMailDefaults::values() as $key => $value) {
            $definition = SiteSettings::definitions()[$key] ?? null;
            if ($definition === null) {
                continue;
            }

            $row = Setting::query()->where('key', $key)->first();
            if ($row === null) {
                Setting::query()->create([
                    'key' => $key,
                    'value' => $value,
                    'public_visible' => $definition['public_visible'],
                ]);

                continue;
            }

            if (trim((string) $row->value) !== '') {
                continue;
            }

            $row->update([
                'value' => $value,
                'public_visible' => $definition['public_visible'],
            ]);
        }
    }
}
