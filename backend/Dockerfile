FROM php:8.2-apache

# Activer PDO MySQL + modules Apache utiles
RUN docker-php-ext-install pdo pdo_mysql \
    && a2enmod rewrite headers

# Autoriser les requêtes sur le port injecté par la plateforme (80 par défaut)
ENV PORT=80
RUN sed -i 's/Listen 80/Listen ${PORT}/g' /etc/apache2/ports.conf \
    && sed -i 's/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/g' /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html
COPY . /var/www/html/

RUN mkdir -p /var/www/html/uploads \
    && chown -R www-data:www-data /var/www/html/uploads \
    && chmod 755 /var/www/html/uploads

EXPOSE 80
