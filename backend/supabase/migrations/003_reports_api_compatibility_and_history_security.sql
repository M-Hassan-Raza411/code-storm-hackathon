-- Expand validation ranges for the API and prevent public clients from forging history.
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_area_label_check;
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_description_check;
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_latitude_check;
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_longitude_check;
ALTER TABLE public.reports ADD CONSTRAINT reports_area_label_length_check CHECK (char_length(trim(area_label)) BETWEEN 1 AND 120);
ALTER TABLE public.reports ADD CONSTRAINT reports_description_length_check CHECK (char_length(trim(description)) BETWEEN 5 AND 2000);
ALTER TABLE public.reports ADD CONSTRAINT reports_latitude_range_check CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE public.reports ADD CONSTRAINT reports_longitude_range_check CHECK (longitude BETWEEN -180 AND 180);

DROP POLICY IF EXISTS report_status_history_public_insert ON public.report_status_history;
REVOKE INSERT (report_id, from_status, to_status, note) ON public.report_status_history FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.add_initial_report_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.report_status_history (report_id, from_status, to_status, note)
  VALUES (NEW.id, NULL, NEW.status, 'Initial community report submitted');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS report_initial_status_history ON public.reports;
CREATE TRIGGER report_initial_status_history AFTER INSERT ON public.reports
FOR EACH ROW EXECUTE FUNCTION public.add_initial_report_status();
