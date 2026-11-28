-- Reference schema and sample data for the AI Travel Planning & Booking platform (MySQL 8).
-- Run once:  mysql -u root -p < database/init.sql   (the admin account is created by the app on first start)
CREATE DATABASE IF NOT EXISTS ai_travel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ai_travel;
CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255),
  auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL',
  provider_id VARCHAR(255),
  role VARCHAR(20) NOT NULL DEFAULT 'USER',
  CONSTRAINT uk_users_provider_provider_id UNIQUE (auth_provider, provider_id));
CREATE TABLE IF NOT EXISTS packages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(150) NOT NULL, city VARCHAR(80) NOT NULL, type VARCHAR(30) NOT NULL DEFAULT 'Tour',
  days INT NOT NULL DEFAULT 1, price INT NOT NULL, rating DOUBLE NOT NULL DEFAULT 4.5, tags VARCHAR(200) DEFAULT '', hue INT NOT NULL DEFAULT 0,
  description VARCHAR(1000), img VARCHAR(255), INDEX idx_packages_city (city), INDEX idx_packages_type (type));
CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, total INT NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'Paid',
  created_at DATETIME(6), contact_name VARCHAR(100), contact_phone VARCHAR(40), FOREIGN KEY (user_id) REFERENCES users(id), INDEX idx_bookings_user (user_id));
CREATE TABLE IF NOT EXISTS booking_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, booking_id BIGINT NOT NULL, package_id BIGINT, title VARCHAR(150), travel_date VARCHAR(30),
  qty INT NOT NULL DEFAULT 1, price INT NOT NULL, FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE);
INSERT INTO packages (title,city,type,days,price,rating,tags,hue,description) VALUES
('West Lake culture day tour','Hangzhou','Tour',1,280,4.7,'nature,culture',190,'Guided walk around West Lake with tea tasting and a boat ride.'),
('Hangzhou lakeside hotel, 2 nights','Hangzhou','Hotel',2,900,4.5,'relax,nature',210,'Lake-view room with breakfast included.'),
('Chengdu food trail','Chengdu','Tour',1,320,4.8,'food,culture',30,'Hotpot, street snacks and a cooking class with a local chef.'),
('Giant panda base ticket','Chengdu','Ticket',1,110,4.6,'nature,family',120,'Early-morning entry ticket, best time to see active pandas.'),
('Terracotta Army day trip','Xi''an','Tour',1,360,4.9,'history,culture',45,'Guide, transfers and entry to the museum and pits.'),
('Xi''an old city stay, 2 nights','Xi''an','Hotel',2,780,4.4,'history,food',20,'Boutique hotel a short walk from the Muslim Quarter.'),
('Shanghai Bund night cruise','Shanghai','Ticket',1,180,4.5,'city,night',230,'Evening river cruise with skyline views.'),
('Shanghai 3-day city package','Shanghai','Package',3,1980,4.7,'city,food,culture',260,'Hotel, museum pass, food walk and Bund cruise in one bundle.');
