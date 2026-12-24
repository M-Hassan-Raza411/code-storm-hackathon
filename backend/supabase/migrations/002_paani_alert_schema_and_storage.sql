-- Compatibility columns required by the storage trigger and expanded API.
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS reporter_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS resolved_at timestamptz NULL;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS moderation_note text NULL;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('waterlogging', 'water_shortage', 'drain_blockage')),
  area_label text NOT NULL CHECK (char_length(trim(area_label)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 5 AND 2000),
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'verified', 'resolved', 'rejected')),
  source text NOT NULL DEFAULT 'community' CHECK (source IN ('community', 'admin', 'demo')),
  reporter_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz NULL,
  resolved_at timestamptz NULL,
  ai_category text NULL,
  ai_summary text NULL,
  ai_confidence numeric NULL CHECK (ai_confidence IS NULL OR (ai_confidence >= 0 AND ai_confidence <= 1)),
  moderation_note text NULL
);

CREATE TABLE IF NOT EXISTS public.report_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  bucket text NOT NULL DEFAULT 'report-photos',
  object_path text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  byte_size bigint NOT NULL CHECK (byte_size > 0 AND byte_size <= 8388608),
  width integer NULL,
  height integer NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.report_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  from_status text NULL,
  to_status text NOT NULL CHECK (to_status IN ('submitted', 'under_review', 'verified', 'resolved', 'rejected')),
  changed_by uuid NULL,
  note text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reports_created_at_desc_idx ON public.reports (created_at DESC);
CREATE INDEX IF NOT EXISTS reports_status_created_at_desc_idx ON public.reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_type_idx ON public.reports (type);
CREATE INDEX IF NOT EXISTS reports_lat_lng_idx ON public.reports (latitude, longitude);
CREATE INDEX IF NOT EXISTS report_media_report_id_idx ON public.report_media (report_id);
CREATE INDEX IF NOT EXISTS report_status_history_report_id_created_at_idx ON public.report_status_history (report_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.touch_reports_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
BEFORE UPDATE ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.touch_reports_updated_at();

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_status_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.reports FROM anon, authenticated;
REVOKE ALL ON public.report_media FROM anon, authenticated;
REVOKE ALL ON public.report_status_history FROM anon, authenticated;

GRANT INSERT (type, area_label, description, latitude, longitude, severity, ai_category, ai_summary, ai_confidence)
  ON public.reports TO anon, authenticated;

GRANT SELECT (id, type, area_label, description, latitude, longitude, severity, status, source, created_at, updated_at, verified_at, resolved_at, ai_category, ai_summary, ai_confidence)
  ON public.reports TO anon, authenticated;

GRANT INSERT (report_id, bucket, object_path, mime_type, byte_size, width, height)
  ON public.report_media TO anon, authenticated;

GRANT SELECT (id, report_id, bucket, object_path, mime_type, byte_size, width, height, created_at)
  ON public.report_media TO anon, authenticated;

GRANT INSERT (report_id, from_status, to_status, note)
  ON public.report_status_history TO anon, authenticated;

GRANT SELECT (id, report_id, from_status, to_status, created_at)
  ON public.report_status_history TO anon, authenticated;

DROP POLICY IF EXISTS reports_public_read ON public.reports;
CREATE POLICY reports_public_read
  ON public.reports
  FOR SELECT
  TO anon, authenticated
  USING (status <> 'rejected');

DROP POLICY IF EXISTS reports_public_insert ON public.reports;
CREATE POLICY reports_public_insert
  ON public.reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'submitted' AND source = 'community');

DROP POLICY IF EXISTS report_media_public_read ON public.report_media;
CREATE POLICY report_media_public_read
  ON public.report_media
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reports r
      WHERE r.id = report_id
        AND r.status <> 'rejected'
    )
  );

DROP POLICY IF EXISTS report_media_public_insert ON public.report_media;
CREATE POLICY report_media_public_insert
  ON public.report_media
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.reports r
      WHERE r.id = report_id
        AND r.status <> 'rejected'
    )
  );

DROP POLICY IF EXISTS report_status_history_public_read ON public.report_status_history;
CREATE POLICY report_status_history_public_read
  ON public.report_status_history
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reports r
      WHERE r.id = report_id
        AND r.status <> 'rejected'
    )
  );

DROP POLICY IF EXISTS report_status_history_public_insert ON public.report_status_history;
CREATE POLICY report_status_history_public_insert
  ON public.report_status_history
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.reports r
      WHERE r.id = report_id
        AND r.status <> 'rejected'
    )
  );

CREATE OR REPLACE FUNCTION public.limit_report_rate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT count(*) FROM public.reports WHERE created_at > now() - interval '1 minute') >= 30 THEN
    RAISE EXCEPTION 'rate_limited';
  END IF;
  NEW.created_at := now();
  NEW.updated_at := now();
  NEW.status := 'submitted';
  NEW.source := 'community';
  NEW.verified_at := NULL;
  NEW.resolved_at := NULL;
  NEW.moderation_note := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reports_rate_limit ON public.reports;
CREATE TRIGGER reports_rate_limit
BEFORE INSERT ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.limit_report_rate();

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'report-photos',
  'report-photos',
  false,
  8388608,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS report_photos_anon_insert ON storage.objects;
CREATE POLICY report_photos_anon_insert
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'report-photos');

DROP POLICY IF EXISTS report_photos_anon_select ON storage.objects;
CREATE POLICY report_photos_anon_select
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'report-photos');
