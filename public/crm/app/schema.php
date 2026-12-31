<?php
declare(strict_types=1);

/** Every table the CRM uses. Times are stored in UTC. */
return [
    'CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        login VARCHAR(80) NOT NULL UNIQUE,
        phone VARCHAR(20) NOT NULL DEFAULT "",
        role ENUM("admin","office","engineer") NOT NULL,
        pass_hash VARCHAR(255) NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        expires_at DATETIME NOT NULL,
        INDEX (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS throttle (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        bucket VARCHAR(100) NOT NULL,
        at DATETIME NOT NULL,
        INDEX (bucket, at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS leads (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(120) NOT NULL DEFAULT "",
        area VARCHAR(80) NOT NULL DEFAULT "",
        work VARCHAR(80) NOT NULL DEFAULT "",
        message TEXT NOT NULL,
        source VARCHAR(40) NOT NULL DEFAULT "",
        stage VARCHAR(40) NOT NULL,
        value_npr INT UNSIGNED NULL,
        follow_up DATE NULL,
        owner_id INT UNSIGNED NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        INDEX (stage), INDEX (follow_up), INDEX (phone),
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS lead_notes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        lead_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NULL,
        body TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        INDEX (lead_id),
        FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS visits (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        lead_id INT UNSIGNED NULL,
        engineer_id INT UNSIGNED NULL,
        title VARCHAR(120) NOT NULL,
        address VARCHAR(160) NOT NULL DEFAULT "",
        lat DECIMAL(9,6) NULL,
        lng DECIMAL(9,6) NULL,
        due_at DATETIME NOT NULL,
        status ENUM("planned","done","cancelled") NOT NULL DEFAULT "planned",
        report TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        INDEX (engineer_id, due_at), INDEX (status, due_at),
        FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE SET NULL,
        FOREIGN KEY (engineer_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS trips (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        client_id CHAR(36) NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        visit_id INT UNSIGNED NULL,
        purpose VARCHAR(120) NOT NULL DEFAULT "",
        started_at DATETIME NOT NULL,
        ended_at DATETIME NULL,
        last_at DATETIME NOT NULL,
        distance_m INT UNSIGNED NOT NULL DEFAULT 0,
        UNIQUE (user_id, client_id), INDEX (ended_at), INDEX (started_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS trip_points (
        trip_id INT UNSIGNED NOT NULL,
        at DATETIME NOT NULL,
        lat DECIMAL(9,6) NOT NULL,
        lng DECIMAL(9,6) NOT NULL,
        accuracy SMALLINT UNSIGNED NOT NULL,
        PRIMARY KEY (trip_id, at),
        FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS settings (
        name VARCHAR(40) PRIMARY KEY,
        body MEDIUMTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
    'CREATE TABLE IF NOT EXISTS audit (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NULL,
        action VARCHAR(160) NOT NULL,
        created_at DATETIME NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
];
