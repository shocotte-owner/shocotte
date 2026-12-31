<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Domain\Authorization\Services\PruneExpiredAdminAuthChallenges;
use Illuminate\Console\Command;

/**
 * 期限切れの管理認証要求を削除する
 */
final class PruneExpiredAdminAuthChallengesCommand extends Command
{
    protected $signature = 'shocotte:admin-two-factor-prune';

    protected $description = 'Delete expired admin authentication challenges';

    /**
     * @param PruneExpiredAdminAuthChallenges $prune 期限切れ要求の削除
     */
    public function handle(PruneExpiredAdminAuthChallenges $prune): int
    {
        $deleted = $prune->prune();
        $this->info('Pruned '.$deleted.' admin auth challenge(s).');

        return self::SUCCESS;
    }
}
