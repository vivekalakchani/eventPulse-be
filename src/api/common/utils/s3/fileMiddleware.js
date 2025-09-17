const dotenv = require("dotenv");
dotenv.config();

exports.processFiles = (files) => {
  const coverImages = [];
  const videoUrls = [];

  // Define supported video mime types
  const videoMimeTypes = ["mp4", "mov", "avi", "mkv", "wmv", "webm"];

  // Helper function to extract the modified path
  const extractModifiedPath = (location) => {
    const baseUrls = [process.env.URL_ONE, process.env.URL_TWO];

    for (const baseUrl of baseUrls) {
      const splitLocation = location.split(baseUrl);
      if (splitLocation.length > 1) {
        return splitLocation[1];
      }
    }

    return null; // Return null if no valid split found
  };

  if (Array.isArray(files)) {
    files.forEach((file) => {
      if (file.location) {
        const modifiedPath = extractModifiedPath(file.location);

        if (modifiedPath) {
          // Construct the CDN URL
          const fileUrl = `https://cdn.EventPulse.com/${modifiedPath}`;

          // Get the file extension to determine if it's a video
          const fileParts = modifiedPath.split(".");
          const fileExtension =
            fileParts.length > 1 ? fileParts.pop().toLowerCase() : "";

          // Check if the file is a video
          if (videoMimeTypes.includes(fileExtension)) {
            videoUrls.push({
              videoName: file.originalname,
              url: fileUrl,
            });
          } else if (fileExtension) {
            // Check for non-empty extension
            // Otherwise, it's a cover image
            coverImages.push({
              imageName: file.originalname,
              url: fileUrl,
            });
          }
        } else {
          console.error(
            "File location does not match expected formats:",
            file.location
          );
        }
      }
    });
  }

  return { coverImages, videoUrls };
};
