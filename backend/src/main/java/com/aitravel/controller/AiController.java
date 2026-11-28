
package com.aitravel.controller;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.ai.AiPlannerService;
import com.aitravel.service.SavedItineraryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

  private final AiPlannerService ai;
  private final SavedItineraryService savedItineraryService;

  public AiController(
          AiPlannerService ai,
          SavedItineraryService savedItineraryService
  ) {
    this.ai = ai;
    this.savedItineraryService = savedItineraryService;
  }

  @PostMapping("/plan")
  public PlanResponse plan(
          @Valid @RequestBody PlanRequest request,
          Authentication authentication
  ) {
    PlanResponse response = ai.plan(request);

    savedItineraryService.save(
            authentication.getName(),
            response
    );

    return response;
  }

  @PostMapping("/chat")
  public ChatResponse chat(@Valid @RequestBody ChatRequest request) {
    return ai.chat(request);
  }
}
