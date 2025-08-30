    -- Supabase Storage Setup for Product Images
    -- Run this in your Supabase SQL Editor

    -- 1. Create the products storage bucket
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('products', 'products', true)
    ON CONFLICT (id) DO NOTHING;

    -- 2. Enable RLS on storage.objects
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

    -- 3. Create policy to allow authenticated users to upload images
    CREATE POLICY "Allow authenticated users to upload product images" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
    bucket_id = 'products'
    AND auth.role() = 'authenticated'
    );

    -- 4. Create policy to allow authenticated users to view product images
    CREATE POLICY "Allow authenticated users to view product images" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'products');

    -- 5. Create policy to allow authenticated users to update their own images
    CREATE POLICY "Allow authenticated users to update product images" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'products')
    WITH CHECK (bucket_id = 'products');

    -- 6. Create policy to allow authenticated users to delete their own images
    CREATE POLICY "Allow authenticated users to delete product images" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'products');

    -- 7. Allow public access to view product images (for the app)
    CREATE POLICY "Allow public to view product images" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'products');

    -- 8. Optional: Clean up old images (run periodically)
    -- DELETE FROM storage.objects
    -- WHERE bucket_id = 'products'
    -- AND created_at < NOW() - INTERVAL '30 days';

    -- Verify the setup
    SELECT id, name, public, created_at
    FROM storage.buckets
    WHERE id = 'products';

    -- Check existing policies
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE tablename = 'objects' AND schemaname = 'storage';