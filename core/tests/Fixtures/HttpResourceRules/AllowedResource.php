<?php

declare(strict_types=1);

namespace Tests\Fixtures\HttpResourceRules;

use App\Domain\Member\Dto\MemberProfileResult;
use App\Enums\RoleSlug;
use App\Http\Resources\MemberProfileResource;
use App\Models\User;
use Carbon\CarbonImmutable;

/**
 * 許可対象の Resource fixture
 */
final class AllowedResource
{
    /**
     * DTO/Model 読取、Wire 変換、別 Resource 委譲は許可する
     *
     * @return array<string, mixed>
     */
    public function format(
        MemberProfileResult $result,
        User $user,
        RoleSlug $role,
        CarbonImmutable $date,
    ): array {
        return [
            'email' => $user->email,
            'attributes' => $user->getAttributes(),
            'role' => $role->value,
            'createdAt' => $date->toIso8601String(),
            'profile' => MemberProfileResource::make($result)->resolve(),
        ];
    }
}
