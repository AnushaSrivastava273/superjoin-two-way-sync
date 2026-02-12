-- DO NOT CREATE NEW DATABASE (Railway already gives one)

-- Table to store the data we want to sync
CREATE TABLE IF NOT EXISTS inventory (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    quantity INT DEFAULT 0,
    price DECIMAL(10, 2) DEFAULT 0.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    external_id VARCHAR(255) UNIQUE
);

-- Metadata to track sync state and prevent loops
CREATE TABLE IF NOT EXISTS sync_metadata (
    id INT AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(255) NOT NULL,
    record_id INT NOT NULL,
    sheet_row_index INT,
    last_synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_sync_source ENUM('DB', 'SHEET') NOT NULL,
    checksum VARCHAR(255),
    UNIQUE KEY (table_name, record_id)
);

-- Logs for visibility
CREATE TABLE IF NOT EXISTS sync_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(50),
    message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
