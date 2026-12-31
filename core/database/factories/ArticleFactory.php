<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Article>
 */
class ArticleFactory extends Factory
{
    protected $model = Article::class;

    /**
     * モデル生成用のデフォルト属性
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->sentence();

        return [
            'title' => ['ja' => $title],
            'slug' => Str::slug($title).'-'.fake()->unique()->numberBetween(1, 99999),
            'body' => ['ja' => '<p>'.fake()->paragraph().'</p>'],
            'excerpt' => ['ja' => fake()->sentence()],
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now(),
        ];
    }
}
