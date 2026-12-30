
package com.SpringBoot.ConnectMeetBackend.Service;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

@Service
public class CloudinaryRecordingService {

    private final Cloudinary cloudinary;

    public CloudinaryRecordingService(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    public Map uploadRecording(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Recording file is empty");
        }

        String publicId = "recording_" + UUID.randomUUID();

        return cloudinary.uploader().upload(
            file.getBytes(),
            ObjectUtils.asMap(
                "resource_type", "video",
                "folder", "connectmeet/recordings",
                "public_id", publicId,
                "overwrite", false
            )
        );
    }

    public void deleteRecording(String publicId) throws IOException {

        if (publicId == null || publicId.isBlank()) {
            throw new IllegalArgumentException("Recording public ID is missing");
        }

        Map result = cloudinary.uploader().destroy(
            publicId,
            ObjectUtils.asMap(
                "resource_type", "video",
                "invalidate", true
            )
        );

        if (!"ok".equals(result.get("result"))) {
            throw new IOException("Unable to delete recording from Cloudinary");
        }
    }
}
