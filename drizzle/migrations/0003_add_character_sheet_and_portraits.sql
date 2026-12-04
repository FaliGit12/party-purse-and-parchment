ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS portrait_path text,
  ADD COLUMN IF NOT EXISTS character_sheet jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE POLICY "Campaign members and admins can view character portraits"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'character-portraits'
  AND (
    EXISTS (
      SELECT 1
      FROM public.user_campaign_ids() AS cid
      WHERE cid::text = (storage.foldername(name))[1]
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
);

CREATE POLICY "Owners and admins can upload character portraits"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'character-portraits'
  AND (
    (
      EXISTS (
        SELECT 1
        FROM public.user_campaign_ids() AS cid
        WHERE cid::text = (storage.foldername(name))[1]
      )
      AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
);

CREATE POLICY "Owners and admins can update character portraits"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'character-portraits'
  AND (
    (
      EXISTS (
        SELECT 1
        FROM public.user_campaign_ids() AS cid
        WHERE cid::text = (storage.foldername(name))[1]
      )
      AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
)
WITH CHECK (
  bucket_id = 'character-portraits'
  AND (
    (
      EXISTS (
        SELECT 1
        FROM public.user_campaign_ids() AS cid
        WHERE cid::text = (storage.foldername(name))[1]
      )
      AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
);

CREATE POLICY "Owners and admins can delete character portraits"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'character-portraits'
  AND (
    (
      EXISTS (
        SELECT 1
        FROM public.user_campaign_ids() AS cid
        WHERE cid::text = (storage.foldername(name))[1]
      )
      AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
);