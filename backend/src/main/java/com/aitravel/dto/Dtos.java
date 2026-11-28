
package com.aitravel.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.math.BigDecimal;
import jakarta.validation.constraints.NotBlank;



public final class Dtos {

    private Dtos() {}

    public record PackageDto(
            Long id,
            String title,
            String city,
            String type,
            int days,
            int price,
            double rating,
            int discountPercentage,
            List<String> tags,
            int hue,
            String desc,
            String img,
            List<PackageAttractionDto> attractions,
            List<PackageItineraryDto> itinerary,
            List<PackageInclusionDto> inclusions
    ) {}

    public record WishlistItemDto(
            Long id,
            String itemType,
            Long itemId,
            String title,
            String city,
            String type,
            int days,
            BigDecimal price,
            double rating,
            String description,
            String img,
            String category,
            String address,
            String duration,
            String currency
    ) {}

    public record PackageAttractionDto(
            Long id,
            Long attractionId,
            String name,
            String category,
            String description,
            String img,
            int dayNumber,
            int displayOrder
    ) {}

    public record PackageItineraryDto(
            Long id,
            int dayNumber,
            String title,
            String description
    ) {}

    public record PackageInclusionDto(
            Long id,
            String itemType,
            String itemName,
            String description,
            BigDecimal price,
            boolean included
    ) {}

    public record PackageForm(
            @NotBlank String title,
            @NotBlank String city,
            String type,
            @Min(1) int days,
            @Min(0) int price,
            Double rating,
            @Min(0) @Max(100) Integer discountPercentage,
            List<String> tags,
            Integer hue,
            String desc,
            String img,
            List<@Valid PackageAttractionForm> attractions
    ) {}

    public record PackageAttractionForm(
            @NotNull Long attractionId,
            @Min(1) int dayNumber,
            @Min(1) int displayOrder
    ) {}

    public record Credentials(
            @NotBlank @Size(max = 255) String name,
            @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 6, max = 100) String pw
    ) {}

    public record AuthResponse(
            String token,
            String name,
            String email,
            String role
    ) {}

    public record OrderItemDto(
            @NotNull @Positive Long id,
            @NotBlank String type,
            String title,
            @NotBlank @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String date,
            @Min(1) @Max(10) int qty,
            BigDecimal price,
            Long bookingItemId
    ) {}

    public record Contact(
            @NotBlank @Size(max = 100) String n,
            @NotBlank @Size(max = 40) String p
    ) {}

    public record OrderRequest(
            @NotEmpty @Size(max = 50) List<@Valid OrderItemDto> items,
            @NotNull @Valid Contact contact
    ) {}

    public record UpdateOrderRequest(
            @NotEmpty @Size(max = 50)
            List<@Valid OrderItemDto> items
    ) {}

    public record OrderDto(
            Long id,
            String date,
            List<OrderItemDto> items,
            BigDecimal total,
            String status,
            String user
    ) {}

    public record PlanRequest(
            @NotBlank @Size(max = 80) String destination,
            @Min(1) @Max(30) int days,
            @Min(1) int budget,
            @Size(max = 10) List<@NotBlank @Size(max = 40) String> interests,
            @Size(max = 1000) String request
    ) {}

    public record PlanItem(
            int day,
            PackageDto pkg
    ) {}

    public record AttractionSuggestion(
            Long id,
            String name,
            String category,
            String description,
            String img,
            Double latitude,
            Double longitude
    ) {}

    public record DayItinerary(
            int day,
            AttractionSuggestion morning,
            AttractionSuggestion afternoon,
            AttractionSuggestion evening,
            String breakfast,
            String lunch,
            String dinner,
            int estimatedExpense,
            String travelTip
    ) {}


    public record PlanResponse(
            String source,
            String destination,
            int days,
            int budget,
            String summary,
            int total,
            List<PlanItem> items,
            List<DayItinerary> itinerary,
            List<String> foodRecommendations,
            List<String> travelTips,
            int estimatedExpenses,
            int estimatedTotal,
            boolean withinBudget,
            int budgetDifference
    ) {
        // Keeps compatibility with existing seven-argument construction
        public PlanResponse(
                String source,
                String destination,
                int days,
                int budget,
                String summary,
                int total,
                List<PlanItem> items
        ) {
            this(
                    source,
                    destination,
                    days,
                    budget,
                    summary,
                    total,
                    items,
                    List.of(),
                    List.of(),
                    List.of(),
                    0,
                    total,
                    total <= budget,
                    total - budget
            );
        }

        // Keeps compatibility with existing ten-argument construction
        public PlanResponse(
                String source,
                String destination,
                int days,
                int budget,
                String summary,
                int total,
                List<PlanItem> items,
                List<DayItinerary> itinerary,
                List<String> foodRecommendations,
                List<String> travelTips
        ) {
            this(
                    source,
                    destination,
                    days,
                    budget,
                    summary,
                    total,
                    items,
                    itinerary,
                    foodRecommendations,
                    travelTips,
                    sumExpenses(itinerary),
                    total + sumExpenses(itinerary),
                    total + sumExpenses(itinerary) <= budget,
                    total + sumExpenses(itinerary) - budget
            );
        }

        private static int sumExpenses(List<DayItinerary> itinerary) {
            if (itinerary == null) {
                return 0;
            }

            return itinerary.stream()
                    .mapToInt(day -> Math.max(0, day.estimatedExpense()))
                    .sum();
        }
    }

    // ===========================
    // AI CHATBOT DTOs
    // ===========================

    public record ChatMessage(
            @NotBlank
            @Pattern(regexp = "user|assistant")
            String role,

            @NotBlank
            @Size(max = 2000)
            String content
    ) {}

    public record ChatRequest(
            @NotBlank
            @Size(max = 1000)
            String message,

            @Size(max = 12)
            List<@Valid ChatMessage> history
    ) {}

    public record ChatResponse(
            String reply,
            String provider
    ) {}

    public record StatusRequest(
            @NotBlank String status
    ) {}

    public record Stats(
            long trips,
            long orders,
            long users,
            BigDecimal revenue
    ) {}

    public record UserDto(
            Long id,
            String name,
            String role
    ) {}

    public record VoucherDto(
            Long id,
            Long bookingId,
            Long bookingItemId,
            String packageTitle,
            String travelDate,
            String voucherCode,
            String status,
            String issuedAt,
            String usedAt,
            String verifiedBy
    ) {}


    // ===========================
    // PASSWORD RESET DTOs
    // ===========================

    public record ForgotPasswordRequest(
            @NotBlank
            @Email
            @Size(max = 255)
            String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank
            @Size(max = 200)
            String token,

            @NotBlank
            @Size(min = 6, max = 100)
            String newPassword
    ) {}

    public record MessageResponse(
            String message
    ) {}

    public record ProfileDto(
            Long id,
            String name,
            String email,
            String role,
            String firstName,
            String lastName,
            String phone,
            LocalDate dateOfBirth,
            String profilePhoto,
            LocalDateTime createdAt
    ) {}

    public record ProfileUpdateRequest(

            @Size(max = 50)
            String firstName,

            @Size(max = 50)
            String lastName,

            @Size(max = 50)
            String name,

            @Email
            @Size(max = 255)
            String email,

            @Size(max = 30)
            String phone,

            LocalDate dateOfBirth,

            @Size(max = 1000)
            String profilePhoto

    ) {}


    public record PaymentRequest(
            @NotBlank
            @Pattern(regexp = "ALIPAY|WECHAT_PAY|DEMO_CARD")
            String paymentMethod,

            boolean simulateFailure
    ) {}

    public record PaymentDto(
            Long id,
            Long bookingId,
            String transactionRef,
            String paymentMethod,
            BigDecimal amount,
            String currency,
            String status,
            LocalDateTime createdAt,
            LocalDateTime paidAt
    ) {}

    public record DestinationForm(
            @NotBlank String name,
            String country,
            String description,
            String img,
            Boolean featured,
            Boolean active,
            Double rating,
            Integer recommendedDays,
            BigDecimal accommodationMin,
            BigDecimal accommodationMax,
            BigDecimal foodMin,
            BigDecimal foodMax,
            BigDecimal transportMin,
            BigDecimal transportMax
    ) {}

    public record AttractionForm(
            @NotNull Long destinationId,
            @NotBlank String name,
            String description,
            String img,
            String category,
            Boolean featured,
            Boolean active,
            Double latitude,
            Double longitude,
            BigDecimal entryFee,
            String currency,
            BigDecimal rating,
            String visitingDuration,
            String address,
            String openingHours,
            String ticketInfo
    ) {}

    public record DestinationDto(
            Long id,
            String name,
            String country,
            String description,
            String img,
            Boolean featured,
            Boolean active,
            Double rating,
            Integer recommendedDays,
            String priceLevel,
            BigDecimal accommodationMin,
            BigDecimal accommodationMax,
            BigDecimal foodMin,
            BigDecimal foodMax,
            BigDecimal transportMin,
            BigDecimal transportMax
    ) {}

    public record AttractionDto(
            Long id,
            Long destinationId,
            String name,
            String description,
            String img,
            String category,
            Boolean featured,
            Boolean active,
            Double latitude,
            Double longitude,
            BigDecimal entryFee,
            String currency,
            BigDecimal rating,
            String visitingDuration,
            String address,
            String openingHours,
            String ticketInfo
    ) {}

    public record GoogleAuthRequest(
            @NotBlank String idToken
    ) {}
    public record NotificationDto(
            Long id,
            String title,
            String message,
            String type,
            boolean read,
            LocalDateTime createdAt
    ) {}

    public record SavedItineraryResponse(
            Long id,
            String destination,
            int days,
            int budget,
            String source,
            String summary,
            LocalDateTime createdAt,
            PlanResponse plan
    ) {}

}
