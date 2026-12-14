-- ============================================================================
-- PLAYZONE Initial Seed Data (Rooms, Facilities, Games, Settings)
-- ============================================================================

INSERT INTO public.rooms (id, name, slug, category, description, price_per_hour, capacity, console_type, tv_spec, image_url, gallery_urls, status, is_featured)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Cyber Pod Alpha',
    'cyber-pod-alpha',
    'Regular Room',
    'Ruangan gaming privat bernuansa neon minimalis yang dirancang untuk sesi mabar kompetitif bersama teman. Dilengkapi sofa ergonomis, DualSense wireless controller terbaru, dan koneksi fiber optik latensi ultra-rendah.',
    50000,
    4,
    'PlayStation 5 Slim',
    '55" 4K QLED 120Hz VRR',
    '/images/rooms/room-regular.svg',
    ARRAY['/images/rooms/room-regular.svg', '/images/rooms/hero-lounge.svg'],
    'available',
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Neon Duo Pod',
    'neon-duo-pod',
    'Regular Room',
    'Pod privat yang nyaman dan kedap suara untuk 2 hingga 4 pemain. Cocok untuk push rank EA FC 25, Tekken 8, atau game co-op dengan audio jernih dan pencahayaan RGB yang dapat diatur.',
    55000,
    4,
    'PlayStation 5',
    '55" 4K OLED 120Hz',
    '/images/rooms/room-regular.svg',
    ARRAY['/images/rooms/room-regular.svg'],
    'available',
    FALSE
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Obsidian VIP Suite',
    'obsidian-vip-suite',
    'VIP Room',
    'Suite gaming kelas atas dengan layar raksasa 75" 4K OLED 120Hz, sistem audio Dolby Atmos 7.1, recliner leather sofa untuk hingga 6 orang, mini kulkas, dan layanan pesan antar snack langsung ke ruangan.',
    120000,
    6,
    'PlayStation 5 Pro',
    '75" 4K OLED 120Hz Dolby Vision',
    '/images/rooms/room-vip.svg',
    ARRAY['/images/rooms/room-vip.svg', '/images/rooms/hero-lounge.svg'],
    'available',
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Quantum Royale Lounge',
    'quantum-royale-lounge',
    'VIP Room',
    'Ruangan pesta gaming paling luas di PLAYZONE untuk nobar turnamen, ulang tahun, atau squad night hingga 8 pemain. Dilengkapi 4 DualSense Edge Pro Controller dan ambient lighting sync.',
    150000,
    8,
    'PlayStation 5 Pro',
    '85" Mini-LED 4K 120Hz',
    '/images/rooms/room-vip.svg',
    ARRAY['/images/rooms/room-vip.svg'],
    'available',
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Apex GT Racing Rig',
    'apex-gt-racing-rig',
    'Simulator Room',
    'Kokpit balap profesional dengan setir Direct Drive force-feedback, pedal load-cell, bucket seat FIA-style, serta dukungan PlayStation VR2 untuk sensasi Gran Turismo 7 & F1 yang sangat realistis.',
    135000,
    2,
    'PlayStation 5 Pro + PSVR2',
    '65" Curved 4K OLED + VR2',
    '/images/rooms/room-simulator.svg',
    ARRAY['/images/rooms/room-simulator.svg', '/images/rooms/hero-lounge.svg'],
    'available',
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Velocity Dual Sim Arena',
    'velocity-dual-sim-arena',
    'Simulator Room',
    'Dua unit racing simulator bersebelahan untuk duel head-to-head bersama rival Anda. Lengkap dengan telemetry display, headphone surround, dan pendingin ruangan khusus.',
    180000,
    4,
    'Dual PlayStation 5 + Fanatec DD',
    'Dual 55" 4K 120Hz Monitor',
    '/images/rooms/room-simulator.svg',
    ARRAY['/images/rooms/room-simulator.svg'],
    'available',
    FALSE
  )
ON CONFLICT (id) DO NOTHING;

-- Room Facilities
INSERT INTO public.room_facilities (room_id, name, icon, description)
VALUES
  ('11111111-1111-4111-8111-111111111101', '2x DualSense Controller', 'gamepad', 'Controller wireless resmi Sony'),
  ('11111111-1111-4111-8111-111111111101', 'Wi-Fi 6 Fiber 1 Gbps', 'wifi', 'Koneksi ultra-stabil untuk multiplayer'),
  ('11111111-1111-4111-8111-111111111101', 'AC & Soundproofing', 'wind', 'Ruangan sejuk dan kedap suara'),
  ('11111111-1111-4111-8111-111111111102', '4x DualSense Controller', 'gamepad', 'Siap untuk mabar 4 pemain'),
  ('11111111-1111-4111-8111-111111111102', 'RGB Ambient Sync', 'sparkles', 'Pencahayaan neon interaktif'),
  ('11111111-1111-4111-8111-111111111103', 'Dolby Atmos 7.1', 'volume', 'Audio sinematik 3D imersif'),
  ('11111111-1111-4111-8111-111111111103', '4x DualSense Edge', 'gamepad', 'Pro controller dengan back paddles'),
  ('11111111-1111-4111-8111-111111111103', 'Mini Bar & Kulkas', 'coffee', 'Minuman dingin tersedia di ruang'),
  ('11111111-1111-4111-8111-111111111103', 'Recliner Leather Sofa', 'sofa', 'Sofa kulit premium super nyaman'),
  ('11111111-1111-4111-8111-111111111104', '85" Mini-LED 120Hz', 'tv', 'Layar ultra-besar untuk squad'),
  ('11111111-1111-4111-8111-111111111104', 'Snack & Beverage Service', 'coffee', 'Tombol panggil pelayan di ruang'),
  ('11111111-1111-4111-8111-111111111104', 'Private Restroom Access', 'shield', 'Akses eksklusif tamu VIP'),
  ('11111111-1111-4111-8111-111111111105', 'Direct Drive Wheel', 'gauge', 'Force feedback presisi tinggi'),
  ('11111111-1111-4111-8111-111111111105', 'PSVR2 Headset', 'eye', 'Virtual reality 4K HDR 120Hz'),
  ('11111111-1111-4111-8111-111111111106', 'Dual Racing Cockpit', 'gauge', '2 rig terhubung LAN head-to-head'),
  ('11111111-1111-4111-8111-111111111106', 'Pro Racing Headset', 'headphones', 'Komunikasi tim tanpa delay')
ON CONFLICT DO NOTHING;

-- Games Catalog
INSERT INTO public.games (id, title, genre, platform, max_players, is_available)
VALUES
  ('22222222-2222-4222-8222-222222222201', 'EA Sports FC 25', 'Sports / Football', 'PS5', 4, TRUE),
  ('22222222-2222-4222-8222-222222222202', 'Tekken 8', 'Fighting', 'PS5', 2, TRUE),
  ('22222222-2222-4222-8222-222222222203', 'Gran Turismo 7', 'Racing Simulation', 'PSVR2', 2, TRUE),
  ('22222222-2222-4222-8222-222222222204', 'NBA 2K25', 'Sports / Basketball', 'PS5', 4, TRUE),
  ('22222222-2222-4222-8222-222222222205', 'Call of Duty: Black Ops 6', 'FPS / Action', 'PS5', 4, TRUE),
  ('22222222-2222-4222-8222-222222222206', 'Marvel Spider-Man 2', 'Action Adventure', 'PS5', 1, TRUE),
  ('22222222-2222-4222-8222-222222222207', 'It Takes Two', 'Co-op Adventure', 'PS5', 2, TRUE),
  ('22222222-2222-4222-8222-222222222208', 'F1 24', 'Racing Simulation', 'PS5', 2, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Default App Settings
INSERT INTO public.app_settings (key, value)
VALUES
  ('booking_rules', '{"open_hour": 10, "close_hour": 24, "payment_timeout_minutes": 15, "max_duration_hours": 8}'::JSONB),
  ('lounge_info', '{"brand_name": "PLAYZONE", "tagline": "Next-Gen Private PlayStation Lounge", "address": "Jl. Senopati Raya No. 88, Jakarta Selatan", "phone": "+62 812-9000-7788", "email": "concierge@playzone.id", "maintenance_mode": false}'::JSONB)
ON CONFLICT (key) DO NOTHING;
