
package com.SpringBoot.ConnectMeetBackend.Service;

import org.springframework.stereotype.Service;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.TimeUnit;

@Service
public class CodeExecutionService {

    public String execute(String language, String code) throws Exception {

        String extension;
        List<String> command = new ArrayList<>();

        switch (language.toLowerCase()) {
            case "java":
                extension = "Main.java";
                break;
            case "python":
                extension = "main.py";
                break;
            case "c++":
            case "cpp":
                extension = "main.cpp";
                break;
            case "javascript":
                extension = "main.js";
                break;
            default:
                return "Unsupported language";
        }

        Path directory = Files.createTempDirectory("connectmeet-");
        Path file = directory.resolve(extension);

        try {
            Files.writeString(file, code);

            switch (language.toLowerCase()) {
                case "java":
                    command = List.of("cmd", "/c", "javac Main.java && java Main");
                    break;
                case "python":
                    command = List.of("python", "main.py");
                    break;
                case "c++":
                case "cpp":
                    command = List.of("cmd", "/c",
                            "g++ main.cpp -o main && main.exe");
                    break;
                case "javascript":
                    command = List.of("node", "main.js");
                    break;
            }

            ProcessBuilder builder = new ProcessBuilder(command);
            builder.directory(directory.toFile());
            builder.redirectErrorStream(true);

            Process process = builder.start();

            String output;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                StringBuilder result = new StringBuilder();
                String line;

                while ((line = reader.readLine()) != null) {
                    if (result.length() > 50000) {
                        result.append("\nOutput limit reached.");
                        process.destroyForcibly();
                        break;
                    }
                    result.append(line).append("\n");
                }

                output = result.toString();
            }

            if (!process.waitFor(5, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                return "Execution timed out.";
            }

            return output.isBlank() ? "Program executed successfully." : output;

        } finally {
            try (var paths = Files.walk(directory)) {
                paths.sorted(Comparator.reverseOrder())
                     .forEach(path -> {
                         try {
                             Files.deleteIfExists(path);
                         } catch (IOException ignored) {
                         }
                     });
            }
        }
    }
}
