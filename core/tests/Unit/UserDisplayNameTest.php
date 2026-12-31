<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserDisplayName;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** {@see UserDisplayName} */
final class UserDisplayNameTest extends TestCase
{
    /**
     * 名前・メールの組み合わせで表示名を返す
     *
     * @param  string|null $name     登録名
     * @param  string      $email    メール
     * @param  string      $expected 期待表示名
     */
    #[DataProvider('labelCases')]
    public function test_label(?string $name, string $email, string $expected): void
    {
        self::assertSame($expected, UserDisplayName::label($name, $email));
    }

    /**
     * @return array<string, array{0: string|null, 1: string, 2: string}>
     */
    public static function labelCases(): array
    {
        return [
            'named' => ['Alice', 'alice@example.com', 'Alice'],
            'null_name' => [null, 'bob@example.com', 'bob'],
            'empty_name' => ['', 'carol@example.com', 'carol'],
            'whitespace_name' => ['  ', 'dave@example.com', 'dave'],
            'no_at' => [null, 'not-an-email', 'not-an-email'],
        ];
    }
}
