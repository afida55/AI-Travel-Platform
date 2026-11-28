
package com.aitravel.controller;

import com.aitravel.service.BravePlaceService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/attractions")
public class AdminAttractionLocationController {

    private final BravePlaceService bravePlaceService;

    public AdminAttractionLocationController(
            BravePlaceService bravePlaceService) {
        this.bravePlaceService = bravePlaceService;
    }

    @PostMapping("/coordinates/fill/{destinationId}")
    public BravePlaceService.GeocodeSummary fillCoordinates(
            @PathVariable Long destinationId) {

        return bravePlaceService.fillMissingCoordinates(destinationId);
    }
}
