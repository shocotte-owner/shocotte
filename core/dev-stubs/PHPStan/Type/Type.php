<?php

declare(strict_types=1);

namespace PHPStan\Type;

/** IDE stub（実行時は phpstan.phar が正） */
interface Type
{
    /**
     * @return list<string>
     */
    public function getObjectClassNames(): array;
}
