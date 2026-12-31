<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminAuthSessionChallenges;
use App\Domain\Authorization\Services\AdminRecoveryCodeGenerator;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Support\Carbon;

/** 確認済みの認証情報を設定保存まで隔離する */
final readonly class AdminTwoFactorSettingsPreparation
{
    /** 確認要求の方式 */
    public const string METHOD_KEY = 'admin.two_factor_destination_method';

    /** 準備中のコードハッシュと確認状態 */
    public const string PENDING_KEY = 'admin.two_factor_destination_pending';

    /**
     * @param AdminAuthSessionChallenges        $challenges 確認要求
     * @param AdminTwoFactorSettingsProofWriter $writer     単回証明
     * @param AdminAuthCodeMac                  $codeMac    コードのハッシュ
     * @param AdminRecoveryCodeGenerator        $codes      コード生成
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminTwoFactorSettingsProofWriter $writer, private AdminAuthCodeMac $codeMac, private AdminRecoveryCodeGenerator $codes) {}

    /**
     * 新しい確認では前回の証明と準備情報を使わない
     *
     * @param string $method 確認先の方式
     */
    public function begin(string $method): void
    {
        session()->forget([self::PENDING_KEY, AdminTwoFactorSettingsProof::DESTINATION_KEY]);
        session()->put(self::METHOD_KEY, $method);
    }

    /**
     * 実際のコード確認後、必要なときだけ保管用コードを一度返す
     *
     * @param User               $actor     操作者
     * @param AdminAuthChallenge $challenge 確認要求
     * @param string             $method    確認した方式
     * @param integer|null       $step      確認した TOTP ステップ
     * @return array<string, mixed>
     */
    public function verified(User $actor, AdminAuthChallenge $challenge, string $method, ?int $step = null): array
    {
        $codes = [];
        if (! AdminTwoFactorRecoveryCode::query()->where('user_id', $actor->id)->whereNull('used_at')->exists()) {
            $codes = $this->codes->generate();
        }
        $confirmedAt = now();
        session()->put(self::PENDING_KEY, [
            'challengeId' => $challenge->id,
            'method' => $method,
            'hashes' => array_map($this->codeMac->hashHighEntropyCode(...), $codes),
            'step' => $step,
            'confirmedAt' => $confirmedAt->toAtomString(),
            'acknowledged' => $codes === [],
        ]);
        $challenge->forceFill(['verified_at' => $confirmedAt, 'code_hmac' => null, 'hmac_key_id' => null])->save();
        if ($codes !== []) {
            return ['status' => 'recoveryCodes', 'method' => $method, 'recoveryCodes' => $codes];
        }
        $this->writer->writeDestination($actor, $method, $challenge->id, $confirmedAt->toAtomString());

        return ['status' => 'destinationConfirmed', 'method' => $method];
    }

    /**
     * コード保管の確認後に保存用証明を発行する
     *
     * @param User $actor 操作者
     * @return array<string, mixed>
     */
    public function acknowledge(User $actor): array
    {
        $pending = $this->pending();
        $challenge = $this->challenge($actor);
        if ($pending === null || $challenge === null || ! $this->matches($pending, $challenge) || $pending['acknowledged']) {
            return ['status' => 'ineligible'];
        }
        $pending['acknowledged'] = true;
        session()->put(self::PENDING_KEY, $pending);
        $this->writer->writeDestination($actor, $pending['method'], $challenge->id, $pending['confirmedAt']);

        return ['status' => 'destinationConfirmed', 'method' => $pending['method']];
    }

    /**
     * 証明と準備情報が同じ有効要求に結び付いているか
     *
     * @param User   $actor  操作者
     * @param string $method 保存する方式
     */
    public function ready(User $actor, string $method): bool
    {
        $pending = $this->pending();
        $challenge = $this->challenge($actor);
        $proof = session(AdminTwoFactorSettingsProof::DESTINATION_KEY);

        return $pending !== null && $challenge !== null && is_array($proof)
            && $pending['method'] === $method && $pending['acknowledged']
            && ($proof['challengeId'] ?? null) === $challenge->id
            && $this->matches($pending, $challenge);
    }

    /**
     * 設定保存の transaction 内で確認済み資格情報とコードを本保存する
     *
     * @param User   $actor  操作者
     * @param string $method 保存する方式
     */
    public function persist(User $actor, string $method): void
    {
        $pending = $this->pending();
        $challenge = $this->challenge($actor);
        if ($pending === null || $challenge === null || ! $this->ready($actor, $method)) {
            throw new \LogicException('The authentication preparation is no longer valid.');
        }
        if ($method === AdminTwoFactorMethod::Totp->value && is_string($challenge->pending_secret)) {
            AdminTwoFactorCredential::query()->updateOrCreate(['user_id' => $actor->id], [
                'secret' => $challenge->pending_secret,
                'confirmed_at' => now(),
                'last_used_step' => $pending['step'],
            ]);
        }
        foreach ($pending['hashes'] as $hash) {
            AdminTwoFactorRecoveryCode::query()->create(['user_id' => $actor->id, 'code_hash' => $hash]);
        }
        $challenge->forceFill(['consumed_at' => now(), 'pending_secret' => null])->save();
    }

    /** 保存後に証明と準備情報を破棄する */
    public function clear(): void
    {
        session()->forget([self::PENDING_KEY, self::METHOD_KEY, AdminTwoFactorSettingsEmailDestination::CHALLENGE_KEY, AdminTwoFactorSettingsProof::DESTINATION_KEY]);
    }

    /**
     * @param User $actor 操作者
     */
    private function challenge(User $actor): ?AdminAuthChallenge
    {
        return $this->challenges->open($actor, AdminTwoFactorSettingsEmailDestination::CHALLENGE_KEY, AdminAuthChallengeType::SettingsDestination);
    }

    /**
     * @return array{challengeId: int, method: string, hashes: list<string>, step: int|null, confirmedAt: string, acknowledged: bool}|null
     */
    private function pending(): ?array
    {
        $payload = session(self::PENDING_KEY);
        if (! is_array($payload)) {
            return null;
        }

        /** @var array{challengeId: int, method: string, hashes: list<string>, step: int|null, confirmedAt: string, acknowledged: bool} $payload */
        return $payload;
    }

    /**
     * @param array{challengeId: int, method: string, hashes: list<string>, step: int|null, confirmedAt: string, acknowledged: bool} $pending   準備情報
     * @param AdminAuthChallenge                                                                                                     $challenge 確認要求
     */
    private function matches(array $pending, AdminAuthChallenge $challenge): bool
    {
        $confirmed = Carbon::parse($pending['confirmedAt']);

        return $challenge->verified_at !== null
            && $challenge->verified_at->toAtomString() === $pending['confirmedAt']
            && $pending['challengeId'] === $challenge->id
            && $pending['method'] === session(self::METHOD_KEY)
            && $confirmed->lessThanOrEqualTo(now())
            && $confirmed->greaterThan(now()->subSeconds((int) config('shocotte.admin_two_factor.proof_ttl_seconds')));
    }
}
