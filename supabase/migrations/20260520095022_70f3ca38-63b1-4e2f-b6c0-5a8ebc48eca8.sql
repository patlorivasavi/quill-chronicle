
DROP POLICY "Public read media" ON storage.objects;
CREATE POLICY "Owner list own media" ON storage.objects FOR SELECT
  USING (bucket_id = 'blog-media' AND auth.uid()::text = (storage.foldername(name))[1]);
