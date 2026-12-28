-- Runs once, when the MySQL container is first created.

-- Database for `npm test`, so tests never touch your development data.
CREATE DATABASE IF NOT EXISTS sleekflow_todo_test;
GRANT ALL PRIVILEGES ON sleekflow_todo_test.* TO 'sleekflow'@'%';

-- `prisma migrate dev` creates a temporary "shadow" database to check migrations.
GRANT ALL PRIVILEGES ON `prisma_migrate_shadow_db%`.* TO 'sleekflow'@'%';
