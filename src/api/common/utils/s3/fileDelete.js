const { S3Client, DeleteObjectsCommand } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  credentials: {
    secretAccessKey: process.env.SECRETACCESSKEY,
    accessKeyId: process.env.ACCESSKEY_ID,
  },
  region: process.env.REGION,
});

const deleteVideosFromS3 = async (urls) => {
  if (!Array.isArray(urls) || urls.length === 0) return;

  // Prepare the delete parameters
  const deleteParams = {
    Bucket: process.env.S3_BUCKET_NAME,
    Delete: {
      Objects: urls.map((url) => {
        // Extract the key correctly from the URL
        const key = url.split("cdn.EventPulse.com/")[1]; // Adjust this based on your URL structure
        if (!key) {
          throw new Error(`Unable to extract key from URL: ${url}`);
        }
        return { Key: key };
      }),
    },
  };

  try {
    const data = await s3.send(new DeleteObjectsCommand(deleteParams));
  } catch (error) {
    console.error("Error deleting S3 objects:", error);
    console.error("Delete Parameters:", JSON.stringify(deleteParams, null, 2)); // Better formatting for debugging
    throw new Error("Failed to delete S3 objects");
  }
};

module.exports = {
  deleteVideosFromS3,
};
