
package com.aitravel.controller;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.service.PackageService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/packages")
public class PackageController {

  private final PackageService packages;

  public PackageController(PackageService packages) {
    this.packages = packages;
  }

  @GetMapping
  public List<PackageDto> list(
          @RequestParam(required = false) String q,
          @RequestParam(required = false) String type,
          @RequestParam(required = false) Long destinationId) {

    return packages.search(q, type, destinationId);
  }

  @GetMapping("/{id}")
  public PackageDto get(@PathVariable Long id) {
    return packages.get(id);
  }
}
