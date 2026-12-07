CREATE DATABASE IF NOT EXISTS monitoring_spk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE monitoring_spk;

CREATE TABLE IF NOT EXISTS users (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(255) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE,
 password VARCHAR(255) NOT NULL,
 role VARCHAR(50) NOT NULL DEFAULT 'admin',
 remember_token VARCHAR(100) NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS section_admin_names (
 created_by VARCHAR(100) NOT NULL PRIMARY KEY,
 display_name VARCHAR(255) NOT NULL,
 section_name VARCHAR(255) NOT NULL DEFAULT '',
 is_deleted TINYINT(1) NOT NULL DEFAULT 0,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS section_admin_code_aliases (
 old_code VARCHAR(100) NOT NULL PRIMARY KEY,
 new_code VARCHAR(100) NOT NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_section_admin_alias_target (new_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS spk_imports (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 report_year SMALLINT UNSIGNED NOT NULL,
 report_month TINYINT UNSIGNED NOT NULL,
 header_filename VARCHAR(255) NOT NULL,
 analisa_filename VARCHAR(255) NOT NULL,
 header_count INT UNSIGNED NOT NULL DEFAULT 0,
 analisa_count INT UNSIGNED NOT NULL DEFAULT 0,
 status VARCHAR(50) NOT NULL DEFAULT 'processed',
 uploaded_by BIGINT UNSIGNED NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_spk_import_period (report_year, report_month),
 CONSTRAINT fk_import_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS spk_headers (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 spk_import_id BIGINT UNSIGNED NOT NULL,
 spk_code VARCHAR(255) NOT NULL,
 mandor_name VARCHAR(255) NULL,
 spk_status VARCHAR(255) NULL,
 created_by VARCHAR(255) NULL,
 raw_data LONGTEXT NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_header_code (spk_code),
 UNIQUE KEY uq_header_import_spk_code (spk_import_id, spk_code),
 INDEX idx_header_created_by (created_by),
 CONSTRAINT fk_header_import FOREIGN KEY (spk_import_id) REFERENCES spk_imports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS spk_analyses (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 spk_import_id BIGINT UNSIGNED NOT NULL,
 spk_no VARCHAR(255) NOT NULL,
 bagian VARCHAR(255) NULL,
 nama VARCHAR(255) NULL,
 tgl_spk DATE NULL,
 spk_day TINYINT UNSIGNED NULL,
 spk_status VARCHAR(255) NULL,
 created_by VARCHAR(255) NULL,
 is_open TINYINT UNSIGNED NOT NULL DEFAULT 0,
 tepat_waktu INT UNSIGNED NOT NULL DEFAULT 0,
 tiga_tujuh_hari INT UNSIGNED NOT NULL DEFAULT 0,
 lebih_tujuh_hari INT UNSIGNED NOT NULL DEFAULT 0,
 spk_count TINYINT UNSIGNED NOT NULL DEFAULT 1,
 raw_data LONGTEXT NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_analysis_spk_no (spk_no),
 INDEX idx_analysis_bagian (bagian),
 INDEX idx_analysis_date (tgl_spk),
 INDEX idx_analysis_created_by (created_by),
 INDEX idx_analysis_import_user_day (spk_import_id, created_by, spk_day),
 UNIQUE KEY uq_analysis_import_spk_no (spk_import_id, spk_no),
 CONSTRAINT fk_analysis_import FOREIGN KEY (spk_import_id) REFERENCES spk_imports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-10032769','Hartini Br','Bromelain');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-04781','Agus SK','Cassava');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-04604','Dedi','Pengamatan');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-01165','Leni','Mixer');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-04612','Iffan','Mixer');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-04623','Kiki','Boom Spray');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-31126','Riska','NS Wilayah 1 2');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-02132','Hartini','NS Wilayah 3');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-01235','Tito','NS Wilayah 4');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-02740','Ani','NS Wilayah 5 6');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-02185','Nandang','NS Wilayah 5 7');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-03584','Mimin','Planting');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-04602','Hendra','Planting');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-02160','Hadad','Planting');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-10033919','Eka','Landprep');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-05060','Akbar','FS');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-10017966','Fahrul','FS');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-01953','Rahmad','FS');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-10006509','Agus','Bambu');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-10033841','Amel','Pepaya');
INSERT IGNORE INTO section_admin_names(created_by,display_name,section_name) VALUES('GGP-03069','Imam Muaziz','Boom Spray');
