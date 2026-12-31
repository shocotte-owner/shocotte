# Shocotte core（本番）
FROM php:8.5.14-cli-alpine

# テーマのビルドには Web と同じバージョンの Node.js を使う
COPY --from=node:26.15.1-alpine /usr/local/bin/node /usr/local/bin/node
COPY --from=node:26.15.1-alpine /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -sf ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
    && apk add --no-cache libatomic git unzip libpng-dev libzip-dev icu-dev tzdata \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql gd zip intl

RUN apk add --no-cache --virtual .redis-build-deps $PHPIZE_DEPS \
    && pecl install redis-6.3.0 \
    && docker-php-ext-enable redis \
    && apk del git .redis-build-deps

COPY docker/php/conf.d/uploads.ini /usr/local/etc/php/conf.d/uploads.ini
COPY docker/php/conf.d/timezone.ini /usr/local/etc/php/conf.d/timezone.ini

COPY --from=composer:2.11 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html
ENV TZ=Asia/Tokyo

COPY core/composer.json core/composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --optimize-autoloader \
    --no-scripts

COPY core/ ./
# 開発機の package / services キャッシュは dev 依存（Collision 等）を含む。本番では捨てる。
RUN rm -f bootstrap/cache/packages.php bootstrap/cache/services.php \
    && composer dump-autoload --optimize --no-dev --no-scripts \
    && mkdir -p storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views bootstrap/cache \
    && chmod -R ug+rwx storage bootstrap/cache

EXPOSE 8000
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
