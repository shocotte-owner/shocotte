<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開多言語 OFF 中の固定ページ保存で、既存の他言語を残す
 */
final class PageLocalePreserveApiTest extends TestCase
{
    use RefreshDatabase;

    /** OFF 中に主言語だけ送っても、本文とフォーム部品の他言語は残る */
    public function test_update_while_multilingual_disabled_keeps_existing_locales(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $page = Page::factory()->create([
            'page_type' => 'form',
            'title' => ['ja' => '古いタイトル', 'en' => 'Old title'],
            'eyebrow' => ['ja' => '古い眉', 'en' => 'Old eyebrow'],
            'lead' => ['ja' => '古いリード', 'en' => 'Old lead'],
            'cta_label' => ['ja' => '古いボタン', 'en' => 'Old button'],
            'body' => ['ja' => '<p>日本語</p>', 'en' => '<p>English</p>'],
            'meta_title' => ['ja' => '古いメタ', 'en' => 'Old meta'],
            'meta_description' => ['ja' => '古い説明', 'en' => 'Old description'],
            'success_message' => ['ja' => '古い完了', 'en' => 'Old done'],
            'form_confirmation_email_footer' => ['ja' => '古いフッター', 'en' => 'Old footer'],
            'form_parts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => ['ja' => 'プラン', 'en' => 'Plan'],
                    'required' => true,
                    'options' => ['ja' => ['基本', '追加'], 'en' => ['Basic', 'Extra']],
                ],
            ],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($page->updated_at);
        $this->assertNotNull($updatedAt);

        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
        ]);

        $this->putJson('/api/admin/pages/'.$page->id, [
            'title' => '新しいタイトル',
            'eyebrow' => '新しい眉',
            'lead' => '新しいリード',
            'ctaLabel' => '新しいボタン',
            'slug' => $page->slug,
            'body' => '<p>更新した本文</p>',
            'metaTitle' => '新しいメタ',
            'metaDescription' => '新しい説明',
            'pageType' => 'form',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'formParts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => '新しいプラン',
                    'required' => true,
                    'options' => ['標準', '拡張'],
                ],
            ],
            'successMessage' => '新しい完了',
            'formConfirmationEmailFooter' => '新しいフッター',
        ])->assertOk();

        $fresh = $page->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(['ja' => '新しいタイトル', 'en' => 'Old title'], $fresh->title);
        $this->assertSame(['ja' => '新しい眉', 'en' => 'Old eyebrow'], $fresh->eyebrow);
        $this->assertSame(['ja' => '新しいリード', 'en' => 'Old lead'], $fresh->lead);
        $this->assertSame(['ja' => '新しいボタン', 'en' => 'Old button'], $fresh->cta_label);
        $this->assertSame(
            ['ja' => '<p>更新した本文</p>', 'en' => '<p>English</p>'],
            $fresh->body,
        );
        $this->assertSame(['ja' => '新しいメタ', 'en' => 'Old meta'], $fresh->meta_title);
        $this->assertSame(
            ['ja' => '新しい説明', 'en' => 'Old description'],
            $fresh->meta_description,
        );
        $this->assertSame(['ja' => '新しい完了', 'en' => 'Old done'], $fresh->success_message);
        $this->assertSame(
            ['ja' => '新しいフッター', 'en' => 'Old footer'],
            $fresh->form_confirmation_email_footer,
        );
        $this->assertSame(
            ['ja' => '新しいプラン', 'en' => 'Plan'],
            $fresh->form_parts[0]['label'],
        );
        $this->assertSame(
            ['ja' => ['標準', '拡張'], 'en' => ['Basic', 'Extra']],
            $fresh->form_parts[0]['options'],
        );
    }

    /** OFF 中の空欄は主言語だけを空にし、固定ページ文言の他言語は残す */
    public function test_update_while_multilingual_disabled_keeps_locales_when_cleared(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $page = Page::factory()->create([
            'page_type' => 'form',
            'title' => ['ja' => 'タイトル', 'en' => 'Title'],
            'eyebrow' => ['ja' => '眉', 'en' => 'Eyebrow'],
            'lead' => ['ja' => 'リード', 'en' => 'Lead'],
            'cta_label' => ['ja' => 'ボタン', 'en' => 'Button'],
            'body' => ['ja' => '<p>日本語</p>', 'en' => '<p>English</p>'],
            'meta_title' => ['ja' => 'メタ', 'en' => 'Meta'],
            'meta_description' => ['ja' => '説明', 'en' => 'Description'],
            'success_message' => ['ja' => '完了', 'en' => 'Done'],
            'form_confirmation_email_footer' => ['ja' => 'フッター', 'en' => 'Footer'],
            'form_parts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => ['ja' => 'プラン', 'en' => 'Plan'],
                    'required' => true,
                    'options' => ['ja' => ['基本', '追加'], 'en' => ['Basic', 'Extra']],
                ],
            ],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($page->updated_at);
        $this->assertNotNull($updatedAt);

        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
        ]);

        $this->putJson('/api/admin/pages/'.$page->id, [
            'title' => 'タイトル',
            'eyebrow' => null,
            'lead' => null,
            'ctaLabel' => null,
            'slug' => $page->slug,
            'body' => null,
            'metaTitle' => null,
            'metaDescription' => null,
            'pageType' => 'form',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'formParts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => 'プラン',
                    'required' => true,
                    'options' => ['基本'],
                ],
            ],
            'successMessage' => null,
            'formConfirmationEmailFooter' => null,
        ])->assertOk();

        $fresh = $page->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(['ja' => 'タイトル', 'en' => 'Title'], $fresh->title);
        $this->assertSame(['ja' => '', 'en' => 'Eyebrow'], $fresh->eyebrow);
        $this->assertSame(['ja' => '', 'en' => 'Lead'], $fresh->lead);
        $this->assertSame(['ja' => '', 'en' => 'Button'], $fresh->cta_label);
        $this->assertSame(['ja' => '', 'en' => '<p>English</p>'], $fresh->body);
        $this->assertSame(['ja' => '', 'en' => 'Meta'], $fresh->meta_title);
        $this->assertSame(['ja' => '', 'en' => 'Description'], $fresh->meta_description);
        $this->assertSame(['ja' => '', 'en' => 'Done'], $fresh->success_message);
        $this->assertSame(['ja' => '', 'en' => 'Footer'], $fresh->form_confirmation_email_footer);
        $this->assertSame(['ja' => 'プラン', 'en' => 'Plan'], $fresh->form_parts[0]['label']);
        $this->assertSame(
            ['ja' => ['基本'], 'en' => ['Basic', 'Extra']],
            $fresh->form_parts[0]['options'],
        );
    }

    /** ON 中は送った言語マップで置き換える */
    public function test_update_while_multilingual_enabled_replaces_with_sent_map(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $page = Page::factory()->create([
            'page_type' => 'form',
            'title' => ['ja' => '古いタイトル', 'en' => 'Old title'],
            'form_parts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => ['ja' => 'プラン', 'en' => 'Plan'],
                    'required' => true,
                    'options' => ['ja' => ['基本'], 'en' => ['Basic']],
                ],
            ],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($page->updated_at);
        $this->assertNotNull($updatedAt);

        $this->putJson('/api/admin/pages/'.$page->id, [
            'title' => ['ja' => '日本語だけ'],
            'slug' => $page->slug,
            'pageType' => 'form',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'formParts' => [
                [
                    'fieldKey' => 'plan',
                    'partType' => 'radio',
                    'label' => ['ja' => '日本語プラン'],
                    'required' => true,
                    'options' => ['ja' => ['基本だけ']],
                ],
            ],
        ])->assertOk();

        $fresh = $page->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(['ja' => '日本語だけ'], $fresh->title);
        $this->assertSame(['ja' => '日本語プラン'], $fresh->form_parts[0]['label']);
        $this->assertSame(['ja' => ['基本だけ']], $fresh->form_parts[0]['options']);
    }
}
