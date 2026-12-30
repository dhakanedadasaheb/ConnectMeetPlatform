
package com.SpringBoot.ConnectMeetBackend.Controller;

import com.SpringBoot.ConnectMeetBackend.Service.CodeExecutionService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/developer")
@CrossOrigin(origins = "http://localhost:5173")
public class DeveloperController {

    private final CodeExecutionService codeExecutionService;

    public DeveloperController(CodeExecutionService codeExecutionService) {
        this.codeExecutionService = codeExecutionService;
    }

    @PostMapping("/execute")
    public Map<String, String> execute(@RequestBody Map<String, String> request) {
        try {
            String output = codeExecutionService.execute(
                request.get("language"),
                request.get("code")
            );

            return Map.of("output", output);

        } catch (Exception e) {
            return Map.of("output", "Execution error: " + e.getMessage());
        }
    }
}
