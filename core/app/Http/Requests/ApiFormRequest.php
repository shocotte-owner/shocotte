<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use App\Models\Concerns\MapsApiWireInput;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Wire (camel) → Model 属性 (snake) の入力正規化を行う FormRequest 基底
 *
 * 変換キーの正は Model（InteractsWithApiWireInput）の fillable。Request は modelClass() のみ指定。
 */
abstract class ApiFormRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * @return class-string<Model&MapsApiWireInput>
     */
    abstract protected function modelClass(): string;

    /**
     * このリクエストだけ変換キーを上書きする（更新 API 等）。null なら Model 定義を使う
     *
     * @return list<string>|null
     */
    protected function wireInputKeyOverride(): ?array
    {
        return null;
    }

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        $override = $this->wireInputKeyOverride();

        if ($override !== null) {
            return $override;
        }

        $modelClass = $this->modelClass();

        return $modelClass::apiWireInputKeys();
    }
}
