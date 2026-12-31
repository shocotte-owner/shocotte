<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\FormSubmission;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FormSubmission>
 */
class FormSubmissionFactory extends Factory
{
    protected $model = FormSubmission::class;

    /**
     * モデル生成用のデフォルト属性
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'form_slug' => 'contact',
            'payload' => ['name' => fake()->name(), 'message' => fake()->sentence()],
            'viewed_at' => null,
        ];
    }
}
