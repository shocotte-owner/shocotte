<?php

declare(strict_types=1);

namespace App\Http\Requests\Concerns;

use App\Support\ApiCase;
use Illuminate\Support\Str;

/**
 * validate 前に Wire camel のモデル入力だけ snake に正規化する
 */
trait PreparesWireInput
{
    /**
     * camel→snake 変換対象の snake キー一覧
     *
     * @return list<string>
     */
    abstract protected function wireInputKeys(): array;

    /**
     * validate 前に Wire snake のモデル属性を除去し、camel 由来だけ snake に正規化する
     */
    protected function prepareForValidation(): void
    {
        $wire = $this->all();
        $keys = $this->wireInputKeys();
        $mapped = ApiCase::mapModelInput($wire, $keys);

        foreach ($keys as $snake) {
            unset($wire[$snake], $wire[Str::camel($snake)]);
        }

        $this->replace([...$wire, ...$mapped]);

        // GET では query に camel が残ることがある。マップ済み snake だけ載せる
        foreach ($keys as $snake) {
            $this->query->remove(Str::camel($snake));
            if (array_key_exists($snake, $mapped)) {
                $this->query->set($snake, $mapped[$snake]);
            } else {
                $this->query->remove($snake);
            }
        }
    }
}
