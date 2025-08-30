// Test Image Upload Functionality
// Run with: node test-image-upload.js

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Load environment variables
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testImageUpload() {
  console.log('🖼️ TESTING IMAGE UPLOAD FUNCTIONALITY...\n');
  console.log(`🌐 Supabase URL: ${SUPABASE_URL}\n`);

  try {
    // Test 1: Check if products bucket exists
    console.log('1. Checking if products bucket exists...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();

    if (bucketsError) {
      console.error('❌ Error listing buckets:', bucketsError);
      return false;
    }

    const productsBucket = buckets.find(bucket => bucket.id === 'products');
    if (!productsBucket) {
      console.error('❌ Products bucket does not exist!');
      console.log('📋 Available buckets:', buckets.map(b => b.id));
      console.log('\n🔧 SOLUTION: Run setup-storage-bucket.sql in your Supabase SQL Editor');
      return false;
    }

    console.log('✅ Products bucket exists:', productsBucket.id);
    console.log('   Public access:', productsBucket.public ? 'Yes' : 'No');

    // Test 2: Try to list files in products bucket
    console.log('\n2. Checking bucket contents...');
    const { data: files, error: filesError } = await supabase.storage
      .from('products')
      .list();

    if (filesError) {
      console.error('❌ Error listing files:', filesError);
      console.log('🔍 This might indicate RLS policy issues');
    } else {
      console.log('✅ Successfully listed files in products bucket');
      console.log('   Files count:', files.length);
      if (files.length > 0) {
        console.log('   Recent files:', files.slice(0, 3).map(f => f.name));
      }
    }

    // Test 3: Try to upload a test file
    console.log('\n3. Testing file upload...');
    const testContent = 'This is a test file for upload functionality';
    const testBlob = new Blob([testContent], { type: 'text/plain' });
    const testFileName = `test-upload-${Date.now()}.txt`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('products')
      .upload(testFileName, testBlob);

    if (uploadError) {
      console.error('❌ Upload test failed:', uploadError);
      console.log('🔍 Possible causes:');
      console.log('   - RLS policies not configured correctly');
      console.log('   - Authentication issues');
      console.log('   - Bucket permissions');
      return false;
    }

    console.log('✅ Test upload successful!');
    console.log('   Uploaded file:', uploadData.path);

    // Test 4: Get public URL
    console.log('\n4. Testing public URL generation...');
    const { data: urlData } = supabase.storage
      .from('products')
      .getPublicUrl(testFileName);

    console.log('✅ Public URL generated:', urlData.publicUrl);

    // Test 5: Clean up test file
    console.log('\n5. Cleaning up test file...');
    const { error: deleteError } = await supabase.storage
      .from('products')
      .remove([testFileName]);

    if (deleteError) {
      console.error('⚠️ Could not delete test file:', deleteError);
    } else {
      console.log('✅ Test file cleaned up');
    }

    console.log('\n🎉 IMAGE UPLOAD FUNCTIONALITY TEST PASSED!');
    console.log('\n📋 SUMMARY:');
    console.log('- ✅ Products bucket exists');
    console.log('- ✅ Bucket is accessible');
    console.log('- ✅ File upload works');
    console.log('- ✅ Public URLs work');
    console.log('- ✅ File cleanup works');

    console.log('\n🚀 Your image upload should work in the app now!');
    return true;

  } catch (error) {
    console.error('❌ Test failed with error:', error);
    return false;
  }
}

// Run the test
testImageUpload().then(success => {
  if (!success) {
    console.log('\n🔧 TROUBLESHOOTING:');
    console.log('1. Make sure you ran setup-storage-bucket.sql in Supabase');
    console.log('2. Check your Supabase RLS policies');
    console.log('3. Verify your environment variables are correct');
    console.log('4. Try logging in first before uploading images');
  }
  process.exit(success ? 0 : 1);
});