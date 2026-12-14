-- ============================================================================
-- PLAYZONE Full-Stack Database Schema, RLS, Atomic Booking RPC, Storage & Realtime
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 2. Custom Types / Enums (using CHECK constraints for maximum migration flexibility)

-- 3. Profiles Table (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'operator', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 4. Rooms Table
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('Regular Room', 'VIP Room', 'Simulator Room')),
  description TEXT NOT NULL,
  price_per_hour INTEGER NOT NULL CHECK (price_per_hour > 0),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  console_type TEXT NOT NULL DEFAULT 'PlayStation 5',
  tv_spec TEXT NOT NULL DEFAULT '65" 4K OLED 120Hz',
  image_url TEXT NOT NULL DEFAULT '/images/rooms/room-regular.svg',
  gallery_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'inactive')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rooms_category ON public.rooms(category);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON public.rooms(status);
CREATE INDEX IF NOT EXISTS idx_rooms_featured ON public.rooms(is_featured);

-- 5. Room Facilities Table
CREATE TABLE IF NOT EXISTS public.room_facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'sparkles',
  description TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_room_facilities_room_id ON public.room_facilities(room_id);

-- 6. Games Catalog Table
CREATE TABLE IF NOT EXISTS public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  genre TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('PS5', 'PS4', 'PSVR2')),
  max_players INTEGER NOT NULL DEFAULT 2 CHECK (max_players > 0),
  cover_url TEXT DEFAULT '',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Bookings Table (with GiST Exclusion Constraint preventing Double Booking!)
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE RESTRICT,
  booking_date DATE NOT NULL,
  start_hour INTEGER NOT NULL CHECK (start_hour >= 0 AND start_hour <= 23),
  duration_hours INTEGER NOT NULL CHECK (duration_hours >= 1 AND duration_hours <= 12),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  price_per_hour_snapshot INTEGER NOT NULL CHECK (price_per_hour_snapshot > 0),
  total_price INTEGER NOT NULL CHECK (total_price > 0),
  status TEXT NOT NULL DEFAULT 'Pending Payment' CHECK (
    status IN (
      'Pending Payment',
      'Paid',
      'Waiting Approval',
      'Confirmed',
      'In Progress',
      'Completed',
      'Rejected',
      'Cancelled',
      'Expired'
    )
  ),
  payment_deadline TIMESTAMPTZ NOT NULL,
  notes TEXT DEFAULT '',
  rejection_reason TEXT DEFAULT '',
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_booking_time_valid CHECK (end_at > start_at),
  CONSTRAINT no_overlapping_active_bookings EXCLUDE USING gist (
    room_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (status NOT IN ('Rejected', 'Cancelled', 'Expired'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_room_date ON public.bookings(room_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_deadline ON public.bookings(payment_deadline) WHERE status = 'Pending Payment';

-- 8. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  snap_token TEXT DEFAULT '',
  snap_redirect_url TEXT DEFAULT '',
  payment_type TEXT DEFAULT '',
  transaction_id TEXT DEFAULT '',
  transaction_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    transaction_status IN ('pending', 'settlement', 'capture', 'deny', 'cancel', 'expire', 'failure')
  ),
  fraud_status TEXT DEFAULT '',
  raw_notification JSONB DEFAULT '{}'::JSONB,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON public.payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(transaction_status);

-- 9. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system' CHECK (type IN ('booking', 'payment', 'approval', 'system')),
  related_booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);

-- 10. Reviews Table
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_room_id ON public.reviews(room_id);

-- 11. Application Settings Table
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rooms_updated_at ON public.rooms;
CREATE TRIGGER trg_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function to check current user's role safely (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Automatically create profile on new auth.users signup (ALWAYS assigns 'customer')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Guard against customer/operator self-escalating role or is_active directly via Supabase API
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Allow service_role / postgres migrations (auth.uid() IS NULL)
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();

  IF caller_role IS DISTINCT FROM 'admin' THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can modify role or account status';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Expire overdue Pending Payment bookings so slots are freed immediately
CREATE OR REPLACE FUNCTION public.expire_overdue_bookings()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expired_rec RECORD;
  expired_count INTEGER := 0;
BEGIN
  FOR expired_rec IN
    UPDATE public.bookings
    SET status = 'Expired', updated_at = NOW()
    WHERE status = 'Pending Payment' AND payment_deadline < NOW()
    RETURNING id, user_id, booking_code
  LOOP
    expired_count := expired_count + 1;
    UPDATE public.payments
    SET transaction_status = 'expire', updated_at = NOW()
    WHERE booking_id = expired_rec.id AND transaction_status = 'pending';

    INSERT INTO public.notifications (user_id, title, message, type, related_booking_id)
    VALUES (
      expired_rec.user_id,
      'Booking Kedaluwarsa',
      'Booking ' || expired_rec.booking_code || ' telah kedaluwarsa karena melewati batas waktu pembayaran.',
      'booking',
      expired_rec.id
    );
  END LOOP;

  RETURN expired_count;
END;
$$;

-- Atomic Booking Creation RPC (prevents race conditions & calculates server price)
CREATE OR REPLACE FUNCTION public.create_booking_atomic(
  p_user_id UUID,
  p_room_id UUID,
  p_booking_date DATE,
  p_start_hour INTEGER,
  p_duration_hours INTEGER,
  p_notes TEXT DEFAULT ''
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms;
  v_start_at TIMESTAMPTZ;
  v_end_at TIMESTAMPTZ;
  v_total_price INTEGER;
  v_timeout_minutes INTEGER := 15;
  v_booking_code TEXT;
  v_booking public.bookings;
  v_staff RECORD;
BEGIN
  -- 1. Free expired slots first
  PERFORM public.expire_overdue_bookings();

  -- 2. Validate duration and operating hours (10:00 - 24:00 WIB)
  IF p_duration_hours < 1 OR p_duration_hours > 8 THEN
    RAISE EXCEPTION 'Durasi booking harus antara 1 hingga 8 jam';
  END IF;

  IF p_start_hour < 10 OR (p_start_hour + p_duration_hours) > 24 THEN
    RAISE EXCEPTION 'Jam operasional PLAYZONE adalah pukul 10:00 hingga 24:00 WIB';
  END IF;

  -- 3. Compute exact Asia/Jakarta timestamps
  v_start_at := ((p_booking_date::TEXT || ' ' || LPAD(p_start_hour::TEXT, 2, '0') || ':00:00')::TIMESTAMP AT TIME ZONE 'Asia/Jakarta');
  v_end_at := v_start_at + (p_duration_hours || ' hours')::INTERVAL;

  IF v_start_at <= NOW() - INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'Waktu mulai booking tidak boleh berada di masa lalu';
  END IF;

  -- 4. Lock & check room availability
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ruangan tidak ditemukan';
  END IF;

  IF v_room.status <> 'available' THEN
    RAISE EXCEPTION 'Ruangan sedang tidak tersedia (%).', v_room.status;
  END IF;

  -- 5. Read payment timeout setting if configured
  SELECT COALESCE((value->>'payment_timeout_minutes')::INTEGER, 15)
  INTO v_timeout_minutes
  FROM public.app_settings
  WHERE key = 'booking_rules';

  IF v_timeout_minutes IS NULL OR v_timeout_minutes < 5 THEN
    v_timeout_minutes := 15;
  END IF;

  -- 6. Server-side price calculation
  v_total_price := v_room.price_per_hour * p_duration_hours;

  -- 7. Generate unique booking code
  v_booking_code := 'PZ-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

  -- 8. Insert booking (EXCLUDE constraint enforces zero double-booking atomically)
  INSERT INTO public.bookings (
    booking_code,
    user_id,
    room_id,
    booking_date,
    start_hour,
    duration_hours,
    start_at,
    end_at,
    price_per_hour_snapshot,
    total_price,
    status,
    payment_deadline,
    notes
  )
  VALUES (
    v_booking_code,
    p_user_id,
    p_room_id,
    p_booking_date,
    p_start_hour,
    p_duration_hours,
    v_start_at,
    v_end_at,
    v_room.price_per_hour,
    v_total_price,
    'Pending Payment',
    NOW() + (v_timeout_minutes || ' minutes')::INTERVAL,
    COALESCE(p_notes, '')
  )
  RETURNING * INTO v_booking;

  -- 9. Notify customer
  INSERT INTO public.notifications (user_id, title, message, type, related_booking_id)
  VALUES (
    p_user_id,
    'Booking Dibuat — Menunggu Pembayaran',
    'Booking ' || v_booking.booking_code || ' untuk ' || v_room.name || ' berhasil dibuat. Segera selesaikan pembayaran sebelum batas waktu.',
    'booking',
    v_booking.id
  );

  -- 10. Notify operators & admins
  FOR v_staff IN
    SELECT id FROM public.profiles WHERE role IN ('operator', 'admin') AND is_active = TRUE
  LOOP
    INSERT INTO public.notifications (user_id, title, message, type, related_booking_id)
    VALUES (
      v_staff.id,
      'Booking Baru Masuk',
      'Booking ' || v_booking.booking_code || ' untuk ruangan ' || v_room.name || ' telah dibuat.',
      'booking',
      v_booking.id
    );
  END LOOP;

  RETURN v_booking;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'Jadwal bentrok: slot waktu yang dipilih sudah dipesan oleh pelanggan lain.';
END;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id OR public.current_user_role() IN ('admin', 'operator')
  );

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = id OR public.current_user_role() = 'admin'
  )
  WITH CHECK (
    auth.uid() = id OR public.current_user_role() = 'admin'
  );

CREATE POLICY "profiles_delete_admin_only" ON public.profiles
  FOR DELETE USING (public.current_user_role() = 'admin');

-- ROOMS (Public read, Admin write)
CREATE POLICY "rooms_public_read" ON public.rooms
  FOR SELECT USING (TRUE);

CREATE POLICY "rooms_admin_insert" ON public.rooms
  FOR INSERT WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "rooms_admin_update" ON public.rooms
  FOR UPDATE USING (public.current_user_role() = 'admin');

CREATE POLICY "rooms_admin_delete" ON public.rooms
  FOR DELETE USING (public.current_user_role() = 'admin');

-- ROOM FACILITIES (Public read, Admin write)
CREATE POLICY "room_facilities_public_read" ON public.room_facilities
  FOR SELECT USING (TRUE);

CREATE POLICY "room_facilities_admin_all" ON public.room_facilities
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- GAMES (Public read, Admin write)
CREATE POLICY "games_public_read" ON public.games
  FOR SELECT USING (TRUE);

CREATE POLICY "games_admin_all" ON public.games
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- BOOKINGS
CREATE POLICY "bookings_select_owner_or_staff" ON public.bookings
  FOR SELECT USING (
    auth.uid() = user_id OR public.current_user_role() IN ('admin', 'operator')
  );

CREATE POLICY "bookings_insert_own" ON public.bookings
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND public.current_user_role() IN ('customer', 'operator', 'admin')
  );

CREATE POLICY "bookings_update_owner_cancel_or_staff" ON public.bookings
  FOR UPDATE USING (
    auth.uid() = user_id OR public.current_user_role() IN ('admin', 'operator')
  );

-- PAYMENTS
CREATE POLICY "payments_select_owner_or_staff" ON public.payments
  FOR SELECT USING (
    auth.uid() = user_id OR public.current_user_role() IN ('admin', 'operator')
  );

CREATE POLICY "payments_insert_owner_or_admin" ON public.payments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR public.current_user_role() = 'admin'
  );

CREATE POLICY "payments_update_staff_only" ON public.payments
  FOR UPDATE USING (public.current_user_role() IN ('admin', 'operator'));

-- NOTIFICATIONS
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

CREATE POLICY "notifications_insert_admin_or_operator" ON public.notifications
  FOR INSERT WITH CHECK (public.current_user_role() IN ('admin', 'operator'));

-- REVIEWS
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (TRUE);

CREATE POLICY "reviews_insert_own_completed_booking" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id AND b.user_id = auth.uid() AND b.status = 'Completed'
    )
  );

-- APP SETTINGS
CREATE POLICY "app_settings_public_read" ON public.app_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "app_settings_admin_all" ON public.app_settings
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- ============================================================================
-- SUPABASE STORAGE BUCKET & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('room-images', 'room-images', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "room_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'room-images');

CREATE POLICY "room_images_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'room-images' AND public.current_user_role() = 'admin'
  );

CREATE POLICY "room_images_admin_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'room-images' AND public.current_user_role() = 'admin'
  );

-- ============================================================================
-- SUPABASE REALTIME PUBLICATION
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'bookings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'payments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
  END IF;
END;
$$;
