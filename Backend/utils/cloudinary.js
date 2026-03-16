const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Upload buffer to Cloudinary
const uploadToCloudinary = async (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      resource_type: 'auto',
      folder: options.folder || 'eira',
      use_filename: true,
      unique_filename: true,
      ...options
    };

    cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    ).end(buffer);
  });
};

// Upload file to Cloudinary
const uploadFile = async (filePath, options = {}) => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      resource_type: 'auto',
      folder: options.folder || 'eira',
      use_filename: true,
      unique_filename: true,
      ...options
    });
    return result;
  } catch (error) {
    throw error;
  }
};

// Delete file from Cloudinary
const deleteFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    throw error;
  }
};

// Generate signed URL for secure uploads
const generateSignedUrl = (options = {}) => {
  const timestamp = Math.round(new Date().getTime() / 1000);
  
  const params = {
    timestamp,
    folder: options.folder || 'eira',
    ...options
  };

  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET);

  return {
    signature,
    timestamp,
    api_key: process.env.CLOUDINARY_API_KEY,
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    ...params
  };
};

// Get optimized image URL
const getOptimizedImageUrl = (publicId, options = {}) => {
  return cloudinary.url(publicId, {
    fetch_format: 'auto',
    quality: 'auto',
    ...options
  });
};

// Generate thumbnail
const generateThumbnail = async (publicId, options = {}) => {
  const thumbnailOptions = {
    width: 150,
    height: 150,
    crop: 'fill',
    gravity: 'face',
    format: 'jpg',
    quality: 'auto',
    ...options
  };

  return cloudinary.url(publicId, thumbnailOptions);
};

// Upload avatar with optimization
const uploadAvatar = async (buffer, userId) => {
  try {
    const result = await uploadToCloudinary(buffer, {
      folder: 'eira/avatars',
      public_id: `avatar_${userId}_${Date.now()}`,
      width: 200,
      height: 200,
      crop: 'fill',
      gravity: 'face',
      format: 'jpg',
      quality: 'auto'
    });
    return result;
  } catch (error) {
    throw error;
  }
};

// Upload journal attachment
const uploadJournalAttachment = async (buffer, userId, originalName) => {
  try {
    const fileExtension = originalName.split('.').pop();
    const result = await uploadToCloudinary(buffer, {
      folder: 'eira/journal-attachments',
      public_id: `journal_${userId}_${Date.now()}`,
      resource_type: 'auto',
      format: fileExtension
    });
    return result;
  } catch (error) {
    throw error;
  }
};

// Upload group message attachment
const uploadGroupAttachment = async (buffer, groupId, userId, originalName) => {
  try {
    const fileExtension = originalName.split('.').pop();
    const result = await uploadToCloudinary(buffer, {
      folder: 'eira/group-attachments',
      public_id: `group_${groupId}_${userId}_${Date.now()}`,
      resource_type: 'auto',
      format: fileExtension
    });
    return result;
  } catch (error) {
    throw error;
  }
};

// Clean up old files (for maintenance)
const cleanupOldFiles = async (folderPath, daysOld = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await cloudinary.api.resources({
      type: 'upload',
      prefix: folderPath,
      max_results: 500
    });

    const filesToDelete = result.resources.filter(resource => {
      const createdAt = new Date(resource.created_at);
      return createdAt < cutoffDate;
    });

    if (filesToDelete.length > 0) {
      const publicIds = filesToDelete.map(file => file.public_id);
      await cloudinary.api.delete_resources(publicIds);
      console.log(`Cleaned up ${filesToDelete.length} old files from ${folderPath}`);
    }

    return filesToDelete.length;
  } catch (error) {
    console.error('Cleanup error:', error);
    throw error;
  }
};

module.exports = {
  cloudinary,
  uploadToCloudinary,
  uploadFile,
  deleteFromCloudinary,
  generateSignedUrl,
  getOptimizedImageUrl,
  generateThumbnail,
  uploadAvatar,
  uploadJournalAttachment,
  uploadGroupAttachment,
  cleanupOldFiles
};
