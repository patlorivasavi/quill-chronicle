
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP POLICY "Auth upload media" ON storage.objects;
DROP POLICY "Owner update media" ON storage.objects;
DROP POLICY "Owner delete media" ON storage.objects;

CREATE POLICY "Auth upload own folder" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'blog-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner update own folder" ON storage.objects FOR UPDATE
  USING (bucket_id = 'blog-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner delete own folder" ON storage.objects FOR DELETE
  USING (bucket_id = 'blog-media' AND auth.uid()::text = (storage.foldername(name))[1]);
