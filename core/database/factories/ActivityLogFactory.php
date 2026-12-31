<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ActivityLog>
 */
class ActivityLogFactory extends Factory
{
    protected $model = ActivityLog::class;

    /**
     * モデル生成用のデフォルト属性
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'action' => fake()->randomElement(['created', 'updated', 'deleted']),
            'subject_type' => 'Article',
            'subject_id' => fake()->numberBetween(1, 100),
            'context' => [],
        ];
    }
}
