package com.aitravel.ai;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.aitravel.dto.Dtos.PlanRequest;
import com.aitravel.entity.TravelPackage;
import com.aitravel.repository.PackageRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class AiPlannerServiceTest {

    private TravelPackage pkg(long id, String city, int days, int price, String tags) {
        TravelPackage travelPackage = new TravelPackage();
        travelPackage.setId(id);
        travelPackage.setTitle("Trip " + id);
        travelPackage.setCity(city);
        travelPackage.setType("Tour");
        travelPackage.setDays(days);
        travelPackage.setPrice(price);
        travelPackage.setRating(4.5);
        travelPackage.setTags(tags);
        return travelPackage;
    }

    @Test
    void fallbackUsesDestinationBudgetAndTripLength() {
        List<TravelPackage> catalog = List.of(
                pkg(1, "Chengdu", 1, 300, "food"),
                pkg(2, "Chengdu", 2, 250, "nature"),
                pkg(3, "Chengdu", 1, 400, "culture"),
                pkg(4, "Xi'an", 1, 100, "history")
        );

        var response = AiPlannerService.fallbackPlan(
                new PlanRequest("Chengdu", 2, 500, List.of("food"), null),
                catalog
        );

        assertEquals("FALLBACK", response.source());
        assertEquals("Chengdu", response.destination());
        assertEquals(2, response.days());
        assertEquals(500, response.budget());
        assertEquals(300, response.total());
        assertEquals(1, response.items().size());
        assertEquals(1, response.items().get(0).day());
        assertEquals(1L, response.items().get(0).pkg().id());
    }

    @Test
    void generatedPlanIsRevalidatedAgainstCatalogBudgetAndDays() {
        List<TravelPackage> catalog = List.of(
                pkg(1, "Chengdu", 1, 300, "food"),
                pkg(4, "Chengdu", 1, 250, "culture"),
                pkg(2, "Chengdu", 2, 250, "nature"),
                pkg(3, "Xi'an", 1, 100, "history")
        );

        var response = AiPlannerService.validatedPlan(
                new PlanRequest("Chengdu", 2, 400, List.of("food"), null),
                catalog,
                List.of(999L, 1L, 1L, 4L, 2L, 3L),
                "DEEPSEEK",
                "Model-supplied summary"
        );

        assertEquals("DEEPSEEK", response.source());
        assertEquals(300, response.total());
        assertEquals(1, response.items().size());
        assertEquals(1, response.items().get(0).day());
        assertTrue(response.items().stream().allMatch(item -> item.day() >= 1 && item.day() <= 2));
    }

    @Test
    void missingApiKeyUsesFallback() {
        PackageRepository repository = mock(PackageRepository.class);
        List<TravelPackage> catalog = List.of(pkg(1, "Chengdu", 1, 320, "food"));
        when(repository.findAll()).thenReturn(catalog);
        AiPlannerService service = new AiPlannerService(repository, new ObjectMapper(), "", "model");

        var response = service.plan(
                new PlanRequest("Chengdu", 1, 500, List.of("food"), "Local dining")
        );

        assertEquals("FALLBACK", response.source());
        assertEquals(320, response.total());
    }

    @Test
    void anthropicFailureUsesFallback() {
        PackageRepository repository = mock(PackageRepository.class);
        List<TravelPackage> catalog = List.of(pkg(1, "Chengdu", 1, 320, "food"));
        when(repository.findAll()).thenReturn(catalog);

        RestClient.Builder clientBuilder = RestClient.builder()
                .baseUrl("https://api.anthropic.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(clientBuilder).build();
        server.expect(requestTo("https://api.anthropic.com/v1/messages"))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY));
        AiPlannerService service = new AiPlannerService(
                repository,
                new ObjectMapper(),
                "configured-key",
                "model",
                clientBuilder.build()
        );

        var response = service.plan(
                new PlanRequest("Chengdu", 1, 500, List.of("food"), null)
        );

        assertEquals("FALLBACK", response.source());
        assertEquals(320, response.total());
        server.verify();
    }

    @Test
    void deepSeekUsesAnthropicCompatibleEndpointAndFallsBackOnFailure() {
        assertEquals(
                "https://api.deepseek.com/anthropic",
                AiPlannerService.resolveBaseUrl("deepseek", "")
        );
        PackageRepository repository = mock(PackageRepository.class);
        List<TravelPackage> catalog = List.of(pkg(1, "Chengdu", 1, 320, "food"));
        when(repository.findAll()).thenReturn(catalog);

        RestClient.Builder clientBuilder = RestClient.builder()
                .baseUrl("https://api.deepseek.com/anthropic");
        MockRestServiceServer server = MockRestServiceServer.bindTo(clientBuilder).build();
        server.expect(requestTo("https://api.deepseek.com/anthropic/v1/messages"))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY));
        AiPlannerService service = new AiPlannerService(
                repository,
                new ObjectMapper(),
                "deepseek",
                "configured-key",
                "",
                clientBuilder.build()
        );

        var response = service.plan(
                new PlanRequest("Chengdu", 1, 500, List.of("food"), null)
        );

        assertEquals("FALLBACK", response.source());
        assertEquals(320, response.total());
        server.verify();
    }

    @Test
    void deepSeekUsesItsConfiguredKeyModelAndReportsTheProviderWhenSuccessful() throws Exception {
        PackageRepository repository = mock(PackageRepository.class);
        List<TravelPackage> catalog = List.of(pkg(1, "Chengdu", 1, 320, "food"));
        when(repository.findAll()).thenReturn(catalog);

        RestClient.Builder clientBuilder = RestClient.builder()
                .baseUrl("https://api.deepseek.com/anthropic");
        MockRestServiceServer server = MockRestServiceServer.bindTo(clientBuilder).build();
        server.expect(requestTo("https://api.deepseek.com/anthropic/v1/messages"))
                .andExpect(org.springframework.test.web.client.match.MockRestRequestMatchers.header(
                        "x-api-key",
                        "deepseek-test-key"
                ))
                .andExpect(jsonPath("$.model").value("deepseek-chat"))
.andExpect(jsonPath("$.messages[0].content").value(
        org.hamcrest.Matchers.containsString("PACKAGE CATALOG:")
))
.andExpect(jsonPath("$.messages[0].content").value(
        org.hamcrest.Matchers.containsString("1|Trip 1|Chengdu|Tour|1d|320 yuan|food")
))
.andExpect(jsonPath("$.messages[0].content").value(
        org.hamcrest.Matchers.containsString("Maximum budget: 500 yuan")
))
.andRespond(org.springframework.test.web.client.response.MockRestResponseCreators
        .withSuccess("""
                {"content":[{"type":"text","text":"{\\"summary\\":\\"Local food pick\\",\\"packageIds\\":[1]}"}]}
                """, MediaType.APPLICATION_JSON));
        AiPlannerService service = new AiPlannerService(
                repository,
                new ObjectMapper(),
                "deepseek",
                AiPlannerService.resolveApiKey("deepseek", "", "deepseek-test-key", "anthropic-test-key"),
                "deepseek-chat",
                clientBuilder.build()
        );

        var response = service.plan(
                new PlanRequest("Chengdu", 1, 500, List.of("food"), "Local dining")
        );

        assertEquals("DEEPSEEK", response.source());
        assertEquals(320, response.total());
        assertEquals(1, response.items().size());
        assertEquals("deepseek-test-key", AiPlannerService.resolveApiKey(
                "deepseek",
                "",
                "deepseek-test-key",
                "anthropic-test-key"
        ));
        server.verify();
    }

    @Test
    void missingMatchingPackagesAreReportedAsFallbackNotAi() {
        PackageRepository repository = mock(PackageRepository.class);
        when(repository.findAll()).thenReturn(List.of(pkg(1, "Xi'an", 1, 320, "food")));
        AiPlannerService service = new AiPlannerService(
                repository,
                new ObjectMapper(),
                "deepseek",
                "configured-key",
                "deepseek-chat",
                RestClient.builder().baseUrl("https://api.deepseek.com/anthropic").build()
        );

        var response = service.plan(
                new PlanRequest("Chengdu", 1, 500, List.of("food"), null)
        );

        assertEquals("FALLBACK", response.source());
        assertTrue(response.items().isEmpty());
        assertTrue(response.summary().contains("No matching catalog trips"));
    }
}
